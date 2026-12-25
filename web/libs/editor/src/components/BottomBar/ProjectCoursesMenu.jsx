import { cloneElement, useState } from "react";
import { DropdownTrigger, Tooltip, Typography } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { Menu } from "../../common/Menu/Menu";
import { CourseListBadge } from "./CourseListBadge";
import styles from "./project-courses-menu.module.css";

/**
 * @typedef {{ id: number, title: string, color?: string | null }} OnDemandCourseItem
 */

/**
 * @param {{
 *   courses: OnDemandCourseItem[],
 *   onSelectCourse: (courseId: number) => void,
 * }} props
 */
function ProjectCoursesMenuContent({ courses, onSelectCourse }) {
  const t = useT();

  if (courses.length === 0) {
    return (
      <Typography variant="body" size="medium" className="text-neutral-content-subtle p-tight">
        {t("editor.toolbar.noProjectCourses")}
      </Typography>
    );
  }

  return (
    <Menu
      closeDropdownOnItemClick
      className={styles.projectCoursesMenu}
      role="menu"
      aria-label={t("editor.toolbar.projectCourses")}
    >
      {courses.map((course) => (
        <Menu.Item
          key={course.id}
          icon={<CourseListBadge color={course.color} />}
          onClick={() => onSelectCourse(course.id)}
          data-testid={`project-courses-menu-item-${course.id}`}
        >
          <span className={styles.courseItemLabel} title={course.title}>
            {course.title}
          </span>
        </Menu.Item>
      ))}
    </Menu>
  );
}

/**
 * @param {{
 *   courses: OnDemandCourseItem[],
 *   onSelectCourse: (courseId: number) => void,
 *   children: React.ReactElement,
 * }} props
 */
export function ProjectCoursesMenu({ courses, onSelectCourse, children }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  const trigger = cloneElement(children, {
    "aria-expanded": open,
  });

  return (
    <Tooltip title={t("editor.toolbar.viewProjectCoursesTooltip")} disabled={open}>
      <span className="inline-flex aspect-square">
        <DropdownTrigger
          alignment="top-center"
          constrainHeight
          dataTestId="project-courses-menu"
          onToggle={setOpen}
          content={<ProjectCoursesMenuContent courses={courses} onSelectCourse={onSelectCourse} />}
        >
          {trigger}
        </DropdownTrigger>
      </span>
    </Tooltip>
  );
}
