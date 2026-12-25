import { observer } from "mobx-react";
import { BookOpenTextIcon } from "@humansignal/icons";
import { Button } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { ProjectCoursesMenu } from "./ProjectCoursesMenu";

export const ProjectCoursesBottomBarButton = observer(({ store }) => {
  const t = useT();
  const courses = store.onDemandCourses ?? [];

  if (store.hideInstructionsForCourses !== true || courses.length === 0) {
    return null;
  }

  const handleSelectCourse = (courseId) => {
    store.onOpenOnDemandCourse?.(courseId);
  };

  return (
    <ProjectCoursesMenu courses={courses} onSelectCourse={handleSelectCourse}>
      <Button
        type="text"
        aria-label={t("editor.toolbar.viewProjectCourses")}
        size="small"
        variant="neutral"
        look="ghost"
        className="aspect-square"
        leading={<BookOpenTextIcon size={24} />}
        data-testid="bottombar-courses-button"
      />
    </ProjectCoursesMenu>
  );
});
