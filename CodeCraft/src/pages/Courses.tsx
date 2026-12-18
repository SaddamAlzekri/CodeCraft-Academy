import { useEffect, useState } from "react";
import Stats from "../components/Courses/Stats";
import Filter from "../components/Courses/Filter";
import Card from "../components/Courses/Card";
import { course as coursesApi, type CourseItem } from "../api";
import "./courses.css";

interface NormalizedCourse extends CourseItem {
  isSpecial: boolean;
}

function normalizeCourse(item: CourseItem): NormalizedCourse {
  const raw = item as CourseItem & { is_special?: boolean };
  return {
    ...item,
    isSpecial: Boolean(raw.isSpecial ?? raw.is_special ?? false),
  };
}

function Courses() {
  const [coursesList, setCoursesList] = useState<NormalizedCourse[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [specialOnly, setSpecialOnly] = useState(false);

  useEffect(() => {
    document.title = search === "" ? "Courses" : `Searching For ${search}`;
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const data = await coursesApi.getAll(controller.signal);
        if (controller.signal.aborted) return;
        setCoursesList(data.map(normalizeCourse));
      } catch {
        if (controller.signal.aborted) return;
      }
    }

    loadCourses();

    return () => controller.abort();
  }, []);

  const allFilteredCourses = coursesList.filter((courseItem) => {
    if (!courseItem.title.toLowerCase().includes(search.toLowerCase()))
      return false;

    if (typeFilter === "free" && courseItem.price !== 0) return false;

    if (typeFilter === "paid" && courseItem.price === 0) return false;

    if (specialOnly && !courseItem.isSpecial) return false;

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
        {allFilteredCourses.map((courseItem) => {
          return <Card key={courseItem.id} {...courseItem} />;
        })}
      </div>
    </>
  );
}

export default Courses;
