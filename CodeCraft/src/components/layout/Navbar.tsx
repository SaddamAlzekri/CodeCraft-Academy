
import { NavLink } from "react-router";

type NavbarProps = {
  onNavigate?: () => void;
};

function Navbar({ onNavigate }: NavbarProps) {
  const links = [
    { to: "/", label: "Home", icon: "⌂" },
    { to: "/about", label: "About", icon: "ⓘ" },
    { to: "/courses", label: "Courses", icon: "▤" },
    { to: "/users", label: "Users", icon: "♟" },
  ];

  return (
    <nav className="site-nav">
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === "/"}
          className={({ isActive }) =>
            `nav-link ${isActive ? "active" : ""}`
          }
          onClick={onNavigate}
        >
          <span className="nav-icon">{link.icon}</span>
          <span>{link.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default Navbar;
