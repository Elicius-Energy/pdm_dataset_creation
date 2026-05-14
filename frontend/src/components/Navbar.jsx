import { NavLink } from 'react-router-dom';
import { Upload, FileAudio, BarChart3 } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand">
        <div className="logo-icon">P</div>
        <h1>PDM <span>Dataset</span> Creator</h1>
      </NavLink>
      <div className="navbar-links">
        <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Upload size={16} /> Upload
        </NavLink>
        <NavLink to="/annotate" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <FileAudio size={16} /> Annotate
        </NavLink>
        <NavLink to="/summary" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <BarChart3 size={16} /> Summary
        </NavLink>
      </div>
    </nav>
  );
}
