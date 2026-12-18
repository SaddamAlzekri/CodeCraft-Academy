import { useEffect, useState } from "react";
import Stats from "../components/Courses/Stats";
import Filter from "../components/Courses/Filter";
import Card from "../components/Courses/Card";
import courses from "../data/courses"
import "./courses.css";

function Courses() {

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [specialOnly, setSpecialOnly] = useState(false);

  useEffect(() => {
    document.title = search === "" ? "Courses" : `Searching For ${search}`;
  }, [search]);

  const allFilteredCourses = courses.filter((course) => {
    if (!course.title.toLowerCase().includes(search.toLowerCase()))
      return false;

    if (typeFilter === "free" && course.price !== 0) return false;

    if (typeFilter === "paid" && course.price === 0) return false;

    if (specialOnly && !course.isSpecial) return false;

    return true;
  });

  return (
    <>
      <Stats courses={allFilteredCourses} />
      <Filter
        search={search}
        setSearch={setSearch}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        specialOnly={specialOnly}
        setSpecialOnly={setSpecialOnly}
      />
      <div className="courses" id="courses">
        {allFilteredCourses.map((course) => {
          return <Card key={course.id} {...course} />;
        })}
      </div>
    </>
  );
}
export default Courses;