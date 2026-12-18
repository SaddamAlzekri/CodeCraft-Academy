import { useEffect } from "react";

function Stats({ courses }) {

  const totalCourses = courses.length;

  useEffect(() => {
    document.title = `Total (${totalCourses})`;
  }, [totalCourses])

  const freeCourses = courses.filter((course) => {
    return (course.price ?? 0) === 0;
  }).length;

  const paidCourses = courses.filter((course) => {
    return course.price > 0;
  }).length;

  const specialCourses = courses.filter((course) => {
    return course.isSpecial === true;
  }).length;

  return (
    <div className="course-stats">
      <div className="course-stats-item">
        <span>{totalCourses}</span>
        <p>Total Courses</p>
      </div>
      <div className="course-stats-item">
        <span>{paidCourses}</span>
        <p>Paid Courses</p>
      </div>
      <div className="course-stats-item">
        <span>{freeCourses}</span>
        <p>Free Courses</p>
      </div>
      <div className="course-stats-item">
        <span>{specialCourses}</span>
        <p>Special Courses</p>
      </div>
    </div>
  );
}

export default Stats;
