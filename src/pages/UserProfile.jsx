import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

export default function UserProfile({ data }) {
  const location = useLocation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(location.state || data);
  }, [location, data]);

  return (
    <div className="user-profile">
      {user && <div className="user-header">
        <div className="uh-left">
          <div className="uh-image">
            <img src="https://i.imgur.com/Qv1WDJq.jpg" alt="Profile" />
            <div className="gradient"></div>
          </div>
        </div>
        <div className="user-links">
          <span><a>@{user.username}</a></span>
          <span>
            {
              user.isPremium ? <a>VIP</a> : <NavLink className="btn" to='/pay'>GET VIP</NavLink>
            }
            <NavLink to="/users-edit" className="btn" state={user}>Edit</NavLink>
          </span>
        </div>
      </div>}
      <section>
        <h2>Transaction History</h2>
        <h1>COMING SOON</h1>
      </section>
      <div className="explore"><NavLink to="/" className="btn">EXPLORE</NavLink></div>
    </div>
  );
}
