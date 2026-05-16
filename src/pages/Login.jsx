// login.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user"); // default role
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // ✅ Use environment variable for API base URL
  const API_URL = process.env.REACT_APP_API_URL || import.meta.env.VITE_API_URL;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    console.log("Login attempt:", { email, password, role }); // debug

    try {
      const res = await axios.post(`${API_URL}/api/login-kpis`, {
        email,
        password,
        role
      });

      console.log("Server response:", res.data);

      const { userId, isadmin, analytics } = res.data;

      if (role === "admin" && isadmin) {
        localStorage.setItem("adminRole", "admin");
        localStorage.setItem("adminUsername", email.split("@")[0]);
        localStorage.setItem("userId", userId);
        localStorage.setItem("adminId", userId);
        localStorage.setItem("userRole", role);
        navigate("/dashboard");
      } else if (role === "user" && !isadmin) {
        localStorage.setItem("userRole", "user");
        localStorage.setItem("userUsername", email.split("@")[0]);
        localStorage.setItem("userId", userId);
        navigate("/dashboard");
      } else {
        setError("Invalid email, password, or role.");
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Invalid email or password.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-[#0f2027] via-[#2c5364] to-[#24243e] font-sans text-white">
      <form
        className="bg-[rgba(233, 233, 239, 1)] rounded-3xl p-10 max-w-sm w-full shadow-xl glass-card border border-[rgba(255,255,255,0.18)]"
        onSubmit={handleLogin}
        style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
      >
        <div className="flex justify-center mb-6">
          <img src="/assets/logo1.png" alt="Logo" className="h-12 drop-shadow-glow" />
        </div>
        <h2 className="text-center text-2xl font-bold mb-4 text-pink-300">
          ESGenius
        </h2>

        <p className="text-center mb-4">
          Logging in as: <span className="font-bold">{role}</span>
        </p>

        <div className="flex justify-center mb-4 gap-4">
          <button
            type="button"
            className={`px-4 py-1 rounded-full font-semibold border transition ${
              role === "admin"
                ? "bg-purple-600 text-white border-purple-600 drop-shadow-glow"
                : "bg-[#232946] text-purple-200 border-purple-300"
            }`}
            onClick={() => setRole("admin")}
          >
            Admin
          </button>
          <button
            type="button"
            className={`px-4 py-1 rounded-full font-semibold border transition ${
              role === "user"
                ? "bg-pink-500 text-white border-pink-500 drop-shadow-glow"
                : "bg-[#232946] text-purple-200 border-purple-300"
            }`}
            onClick={() => setRole("user")}
          >
            User
          </button>
        </div>

        {error && <div className="text-red-400 text-center mb-4">{error}</div>}

        <input
          type="email"
          placeholder="Email"
          className="w-full mb-4 px-4 py-2 rounded-xl border border-purple-300 bg-[#232946] text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-pink-400 transition"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          className="w-full mb-6 px-4 py-2 rounded-xl border border-purple-300 bg-[#232946] text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-pink-400 transition"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold py-2 rounded-xl shadow-lg hover:scale-105 transition-transform"
        >
          Login
        </button>
      </form>

      <style>{`
        .glass-card {
          box-shadow: 0 8px 32px 0 rgba(233, 234, 240, 1);
          transition: box-shadow 0.3s, transform 0.3s;
        }
        .glass-card:hover {
          box-shadow: 0 12px 40px 0 rgba(255,0,128,0.35), 0 8px 32px 0 rgba(250, 250, 252, 1);
          transform: translateY(-8px) scale(1.04) rotate(-1deg);
          border-color: #e879f9;
        }
        .drop-shadow-glow {
          filter: drop-shadow(0 0 8px #e879f9) drop-shadow(0 0 16px #a78bfa);
        }
      `}</style>
    </div>
  );
}
