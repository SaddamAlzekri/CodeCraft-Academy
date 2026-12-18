import { NavLink } from "react-router";
function Navbar() {
  return (
    <nav className="site-nav">
      <NavLink to="/">Home</NavLink>
      <NavLink to="/about">About</NavLink>
      <NavLink to="/courses">Courses</NavLink>
      <NavLink to="/users">Users</NavLink>
      <NavLink to="/register">Register</NavLink>
    </nav>
  );
}
export default Navbar;
