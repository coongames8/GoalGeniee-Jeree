import { Routes, Route, NavLink } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { useContext, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import {
  Close,
  DarkMode,
  Facebook,
  LightMode,
  Menu,
  Telegram,
  WhatsApp,
} from "@mui/icons-material";
import { AuthContext } from "./AuthContext";
import { ThemeContext } from "./ThemeContext";
import { auth, db, getUser, updateUser } from "./firebase";
import { socialLinks } from "./data";
import Logo from "./assets/logo.png";

import Home from "./pages/Home";
import About from "./pages/About";
import AdminTips from "./pages/AdminTips";
import { Login } from "./pages/Login";
import Register from "./pages/Register";
import Error from "./pages/Error";
import Payments from "./pages/Payments/Payments";
import EditTip from "./pages/EditTip";
import UserProfile from "./pages/UserProfile";
import ListUsers from "./pages/ListUsers";
import EditUser from "./pages/EditUser";

const ADMIN_EMAILS = ["kkibetkkoir@gmail.com", "arovanzgamez@gmail.com"];

function App() {
  const { currentUser } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [userData, setUserData] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = currentUser && ADMIN_EMAILS.includes(currentUser.email);

  useEffect(() => {
    const fetchUserDataWithRetry = async () => {
      const email = currentUser?.email;
      if (!email) return;

      let retries = 0;
      while (retries < 5) {
        const userSnap = await getDoc(doc(db, "users", email));
        if (userSnap.exists()) {
          setUserData(userSnap.data());
          break;
        }
        retries++;
        await new Promise((res) => setTimeout(res, 500));
      }
    };

    if (currentUser) fetchUserDataWithRetry();
  }, [currentUser]);

  useEffect(() => {
    if (userData && userData.isPremium) {
      const currentTime = new Date();
      const previousTime = new Date(userData.subDate);
      const { subscription } = userData;
      const timeDifference = currentTime - previousTime;

      const checkTimeAndUpdate = (timeLimitInMs) => {
        if (timeDifference >= timeLimitInMs) {
          updateUser(currentUser.email, false, null, null);
        }
      };

      switch (subscription) {
        case "Daily":
          checkTimeAndUpdate(24 * 60 * 60 * 1000);
          break;
        case "Weekly":
          checkTimeAndUpdate(7 * 24 * 60 * 60 * 1000);
          break;
        case "Monthly":
          if (
            currentTime.getFullYear() > previousTime.getFullYear() ||
            (currentTime.getFullYear() === previousTime.getFullYear() &&
              currentTime.getMonth() > previousTime.getMonth())
          ) {
            updateUser(currentUser.email, false, null, null);
          }
          break;
        case "Yearly":
          if (
            currentTime.getFullYear() > previousTime.getFullYear() ||
            (currentTime.getFullYear() === previousTime.getFullYear() &&
              currentTime.getMonth() > previousTime.getMonth()) ||
            (currentTime.getFullYear() === previousTime.getFullYear() &&
              currentTime.getMonth() === previousTime.getMonth() &&
              currentTime.getDate() > previousTime.getDate())
          ) {
            updateUser(currentUser.email, false, null, null);
          }
          break;
        default:
          return;
      }
    }
  }, [userData]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <HelmetProvider>
      <div className="App">
        <div className="topbar">
          <NavLink to={socialLinks.telegramChannel} title="telegram" target="_blank" rel="noreferrer">
            <Telegram />
          </NavLink>
          <NavLink to={socialLinks.whatsappChannel} title="whatsappa" target="_blank" rel="noreferrer">
            <WhatsApp />
          </NavLink>
          <NavLink to={socialLinks.facebookPage} title="facebook" target="_blank" rel="noreferrer">
            <Facebook />
          </NavLink>
        </div>

        <header className={menuOpen ? "menu-open" : ""}>
          <NavLink to="/" className="logo" onClick={closeMenu}>
            <img src={Logo} alt="quickwin_logo" />
            <span className="brand">QuickWin</span>
          </NavLink>
          <nav className={menuOpen ? "open" : ""}>
            <NavLink to="/" title="predictions" onClick={closeMenu} end>
              Home
            </NavLink>
            <NavLink to="/about" title="about-us" onClick={closeMenu}>
              About
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/tips" title="add-tip" onClick={closeMenu}>
                Add Tips
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/users" title="all-users" onClick={closeMenu}>
                All Users
              </NavLink>
            )}
            <div className="btn-wrapper">
              {currentUser ? (
                <NavLink className="btn" onClick={() => { handleLogout(); closeMenu(); }} title="signout">
                  Logout
                </NavLink>
              ) : (
                <NavLink className="btn" to="/login" onClick={closeMenu} title="login">
                  Log In
                </NavLink>
              )}
            </div>
          </nav>
          <div className="actions">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle dark mode"
            >
              {theme === "dark" ? <LightMode /> : <DarkMode />}
            </button>
            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <Close /> : <Menu />}
            </button>
          </div>
        </header>

        <Routes>
          <Route path="/" element={<Home userData={userData} />} />
          <Route path="pay" element={currentUser ? <Payments setUserData={setUserData} /> : <Login />} />
          <Route path="admin/tips" element={currentUser ? <AdminTips /> : <Login />} />
          <Route path="edit" element={currentUser ? <EditTip /> : <Login />} />
          <Route path="users" element={currentUser ? <ListUsers /> : <Login />} />
          <Route path="users/:id" element={currentUser ? <UserProfile data={userData} /> : <Login />} />
          <Route
            path="users-edit"
            element={currentUser ? <EditUser userData={userData} setUserData={setUserData} /> : <Login />}
          />
          <Route path="about" element={<About />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="*" element={<Error />} />
        </Routes>

        <footer className="footer theme">
          <div className="social">
            <h2>Follow us</h2>
            <div className="wrapper">
              <NavLink to={socialLinks.telegramChannel} title="@powerkingtips" target="_blank" rel="noreferrer">
                <Telegram />
              </NavLink>
              <NavLink to={socialLinks.whatsappChannel} title="whatsappa" target="_blank" rel="noreferrer">
                <WhatsApp />
              </NavLink>
              <NavLink to={socialLinks.facebookPage} title="facebook" target="_blank" rel="noreferrer">
                <Facebook />
              </NavLink>
            </div>
          </div>
          <hr />
          <div className="footer-bottom theme">
            <p>&copy; QuickWin {new Date().getFullYear()}</p>
            <NavLink to="/about#faq" title="what people ask">
              FAQ
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/tips" title="contact">
                ADD TIP
              </NavLink>
            )}
            <button
              className="btn-top"
              onClick={() => window.scrollTo({ top: 0, left: 0, behavior: "smooth" })}
              aria-label="back to top"
            >
              <ArrowUpwardIcon />
            </button>
          </div>
        </footer>
      </div>
    </HelmetProvider>
  );
}

export default App;
