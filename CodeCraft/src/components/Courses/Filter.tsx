//import "./courses-filter.css";

function CoursesFilter({
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  specialOnly,
  setSpecialOnly
}) {
  // console.log(props);
  return (
    <div className="courses-search">
      <label className="courses-search-label" htmlFor="search">
        Search Courses
      </label>

      <div className="courses-search-controls">
        <input
          className="courses-search-input"
          type="text"
          id="search"
          placeholder="Enter Course Title"
          value={search}
          onChange={(event) => setSearch(event.target.value)}/>

        <select
          id="type-filter"
          className="courses-search-select"
          aria-label="Filter Courses By Price"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="all">All Courses</option>
          <option value="free">Free Courses</option>
          <option value="paid">Paid Courses</option>
        </select>

        <label className="courses-special-filter">
          <input
            type="checkbox"
            checked={specialOnly}
            onChange={(event) => setSpecialOnly(event.target.checked)}/>
          Special Courses Only
        </label>

        <button
          className="courses-reset"
          type="button"
          onClick={() => {
            setSearch("");
            setTypeFilter("all");
            setSpecialOnly(false);
          }}
          disabled={search === "" && typeFilter === "all" && !specialOnly}>
          Reset
        </button>
      </div>
    </div>
  )
}

export default CoursesFilter;