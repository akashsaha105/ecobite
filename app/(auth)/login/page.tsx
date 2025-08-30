"use client";
import { useState } from "react";
import { FaGoogle, FaGithub } from "react-icons/fa";
import ParticlesBackground from "@/components/ParticlesBackground"
import { signIn } from "next-auth/react"; 

// --------

import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";




export default function LoginPage() {

  
  // const [email, setEmail] = useState("");
  // const [password, setPassword] = useState("");

  // -------
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");



  const handleSubmit = async(e: React.FormEvent) => {

    // console.log("Login attempt:", { email, password });

    // ------
    // const formData = new FormData(e.currentTarget);
    // const email = formData.get("email");
    // const password = formData.get("password");

    // const res = await signIn("credentials", {
    //   email,
    //   password,
    //   redirect: true, // false if you want to handle manually
    //   callbackUrl: "/Clientdashboard", // where user goes after login
    // });

    // console.log("Login response:", res);


    // -------
    e.preventDefault();
    setError("");
    try {
      // 1. Authenticate user
      const cred = await signInWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      // 2. Fetch user profile
      const userDoc = await getDoc(doc(db, "users", cred.user.uid));
      if (!userDoc.exists()) {
        setError("User data not found");
        return;
      }

      const { role } = userDoc.data();

      // 3. Redirect based on role
      if (role === "client") router.push("/Clientdashboard");
      else if (role === "business") router.push("/restaurantdashboard");
    } catch (err: any) {
      setError("Invalid credentials");
    }
    

  };

  return (
    <div id="login" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 relative">
      {/* Glow effect background */}
      <div className="absolute w-72 h-72 bg-purple-600 rounded-full blur-3xl opacity-30 top-10 left-10"></div>
      <div className="absolute w-96 h-96 bg-indigo-500 rounded-full blur-3xl opacity-30 bottom-10 right-10"></div>
      <ParticlesBackground/>
      {/* Card */}
    <div className="w-full max-w-md bg-gray-900/60 backdrop-blur-xl border border-gray-700 rounded-2xl shadow-lg p-8 z-10">
        {/* Logo */}

        {/* <div className="flex justify-center mb-6">
        </div> */}

        {/* Title */}
        <h2 className="text-2xl font-bold text-center text-white mb-2">
          Welcome Back
        </h2>
        <p className="text-center text-gray-400 mb-6">
          Log in to your account to continue
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
        {error && <p className="text-red-400">{error}</p>}
          <div>
            <label className="text-gray-300 text-sm font-semibold">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              className="w-full mt-2 px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="text-gray-300 text-sm font-semibold">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              className="w-full mt-2 px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Options */}
          <div className="flex justify-between items-center text-sm text-gray-400">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-purple-500" />
              Remember me
            </label>
            <a href="#" className="text-purple-400 hover:underline">
              Forgot password?
            </a>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold transition duration-300"
          >
            Log In
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center">
          <div className="flex-grow h-px bg-gray-700"></div>
          <span className="px-3 text-gray-400 text-sm">Or continue with</span>
          <div className="flex-grow h-px bg-gray-700"></div>
        </div>

        {/* Social Logins */}
        <div className="flex gap-4">
          <button onClick={()=>signIn("google", { callbackUrl: "/clientdashboard" })} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg border border-gray-700 bg-gray-800 text-gray-200 hover:bg-gray-700 transition">
            <FaGoogle /> Google
          </button>
          <button onClick={() => signIn("github", { callbackUrl: "/clientdashboard" })} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg border border-gray-700 bg-gray-800 text-gray-200 hover:bg-gray-700 transition">
            <FaGithub /> GitHub
          </button>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-gray-400">
          Don’t have an account?{" "}
          <a href="/signup" className="text-purple-400 hover:underline">
            Sign up here
          </a>
        </p>
      </div>
    </div>
  );
}
