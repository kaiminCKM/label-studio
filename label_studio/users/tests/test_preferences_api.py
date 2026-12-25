from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from users.tests.factories import UserFactory


class UserPreferencesAPITestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = UserFactory()
        self.client.force_authenticate(user=self.user)
        self.url = reverse('current-user-preferences')

    def test_get_returns_empty_preferences_by_default(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {})

    def test_patch_persists_theme_and_get_returns_it(self):
        response = self.client.patch(self.url, {'theme': 'dark'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'theme': 'dark'})
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'theme': 'dark'})

        get_response = self.client.get(self.url)
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertEqual(get_response.data, {'theme': 'dark'})

    def test_patch_persists_locale_and_preserves_it_when_theme_changes(self):
        response = self.client.patch(self.url, {'locale': 'en-US'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'locale': 'en-US'})
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'locale': 'en-US'})

        get_response = self.client.get(self.url)
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertEqual(get_response.data, {'locale': 'en-US'})

        theme_response = self.client.patch(self.url, {'theme': 'dark'}, format='json')
        self.assertEqual(theme_response.status_code, status.HTTP_200_OK)
        self.assertEqual(theme_response.data, {'locale': 'en-US', 'theme': 'dark'})
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'locale': 'en-US', 'theme': 'dark'})

    def test_patch_rejects_invalid_locale_without_changing_preferences(self):
        self.user.preferences = {'theme': 'dark'}
        self.user.save(update_fields=['preferences'])

        for locale in ('zh', 'fr-FR'):
            with self.subTest(locale=locale):
                response = self.client.patch(self.url, {'locale': locale}, format='json')

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.user.refresh_from_db()
                self.assertEqual(self.user.preferences, {'theme': 'dark'})

    def test_patch_rejects_invalid_theme_without_changing_preferences(self):
        self.user.preferences = {'theme': 'dark'}
        self.user.save(update_fields=['preferences'])

        response = self.client.patch(self.url, {'theme': 'blue'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'theme': 'dark'})

    def test_patch_rejects_unknown_fields_without_changing_preferences(self):
        self.user.preferences = {'theme': 'dark'}
        self.user.save(update_fields=['preferences'])

        response = self.client.patch(self.url, {'unknown': 'x'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'theme': 'dark'})

    def test_patch_merges_and_preserves_other_preferences(self):
        self.user.preferences = {'theme': 'dark', 'locale': 'zh'}
        self.user.save(update_fields=['preferences'])

        response = self.client.patch(self.url, {'theme': 'light'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'theme': 'light', 'locale': 'zh'})
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferences, {'theme': 'light', 'locale': 'zh'})

    def test_unauthenticated_requests_are_rejected(self):
        self.client.force_authenticate(user=None)

        get_response = self.client.get(self.url)
        patch_response = self.client.patch(self.url, {'theme': 'dark'}, format='json')

        self.assertIn(get_response.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))
        self.assertIn(patch_response.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))
