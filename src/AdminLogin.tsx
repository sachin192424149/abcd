/**
 * AdminLogin.tsx
 * 
 * Single-file React Admin Login page.
 * - Black/white/grey theme with accent highlights.
 * - Tailwind CSS for styling.
 * - Framer Motion for micro-animations.
 * - OpenCV.js (webcam) for particle/canvas animation behind login card.
 * - Fallback mouse-driven particles if webcam unavailable.
 * - Toggle for animation on/off.
 * - Basic email validation.
 * 
 * Dependencies:
 *   npm install tailwindcss framer-motion
 *   # For OpenCV.js, add the script tag in public/index.html:
 *   # <script async src="https://docs.opencv.org/4.x/opencv.js"></script>
 * 
 * To run locally:
 *   1. Ensure Tailwind is set up (see tailwind docs).
 *   2. Place this file in src/.
 *   3. Import and render <AdminLogin /> in your App or route.
 * 
 * To show this page when clicking an "Admin Login" button:
 *   - Use a state variable in your parent (e.g., App.tsx) to conditionally render <AdminLogin />.
 */

import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";

// Accent color
const ACCENT = "border-[#00FFD0]";

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AdminLogin: React.FC = () => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [useWebcam, setUseWebcam] = useState(true);
	const [email, setEmail] = useState("");
	const [emailError, setEmailError] = useState("");
	const [password, setPassword] = useState("");
	const [animOn, setAnimOn] = useState(true);
	const [webcamAvailable, setWebcamAvailable] = useState(false);

	// Particle state for fallback
	const [particles, setParticles] = useState<{x:number,y:number,vx:number,vy:number}[]>([]);

	// Try to access webcam and OpenCV.js
	useEffect(() => {
		let stream: MediaStream | null = null;
		let animationFrame: number;
		let cap: any;

		const drawParticles = () => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			// Draw fallback particles
			particles.forEach(p => {
				ctx.beginPath();
				ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
				ctx.fillStyle = "#00FFD0";
				ctx.globalAlpha = 0.7;
				ctx.fill();
			});
		};

		const updateParticles = () => {
			setParticles(prev =>
				prev.map(p => ({
					...p,
					x: Math.max(0, Math.min(canvasRef.current!.width, p.x + p.vx)),
					y: Math.max(0, Math.min(canvasRef.current!.height, p.y + p.vy)),
					vx: p.vx * 0.95,
					vy: p.vy * 0.95,
				}))
			);
		};

		const drawWebcamParticles = () => {
			const canvas = canvasRef.current;
			if (!canvas || !cap) return;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;
			const src = new window.cv.Mat(canvas.height, canvas.width, window.cv.CV_8UC4);
			cap.read(src);
			// Simple effect: draw bright spots as particles
			let gray = new window.cv.Mat();
			window.cv.cvtColor(src, gray, window.cv.COLOR_RGBA2GRAY);
			let thresh = new window.cv.Mat();
			window.cv.threshold(gray, thresh, 200, 255, window.cv.THRESH_BINARY);
			for (let y = 0; y < thresh.rows; y += 20) {
				for (let x = 0; x < thresh.cols; x += 20) {
					if (thresh.ucharPtr(y, x)[0] > 200) {
						ctx.beginPath();
						ctx.arc(x, y, 6, 0, 2 * Math.PI);
						ctx.fillStyle = "#00FFD0";
						ctx.globalAlpha = 0.5;
						ctx.fill();
					}
				}
			}
			src.delete(); gray.delete(); thresh.delete();
		};

		const animate = () => {
			if (!animOn) return;
			if (useWebcam && webcamAvailable && window.cv && cap) {
				drawWebcamParticles();
			} else {
				updateParticles();
				drawParticles();
			}
			animationFrame = requestAnimationFrame(animate);
		};

		// Webcam setup
		if (useWebcam && animOn && window.cv) {
			navigator.mediaDevices.getUserMedia({ video: true })
				.then(s => {
					stream = s;
					setWebcamAvailable(true);
					const video = document.createElement("video");
					video.srcObject = stream;
					video.play();
					video.width = canvasRef.current!.width;
					video.height = canvasRef.current!.height;
					video.onloadedmetadata = () => {
						cap = new window.cv.VideoCapture(video);
						animate();
					};
				})
				.catch(() => {
					setWebcamAvailable(false);
					animate();
				});
		} else {
			animate();
		}

		// Cleanup
		return () => {
			if (stream) stream.getTracks().forEach(t => t.stop());
			cancelAnimationFrame(animationFrame);
		};
		// eslint-disable-next-line
	}, [useWebcam, animOn, webcamAvailable, particles.length]);

	// Mouse fallback: spawn particles on move
	const handleMouse = (e: React.MouseEvent) => {
		if (useWebcam && webcamAvailable) return;
		const rect = canvasRef.current!.getBoundingClientRect();
		setParticles(prev => [
			...prev,
			{
				x: e.clientX - rect.left,
				y: e.clientY - rect.top,
				vx: (Math.random() - 0.5) * 4,
				vy: (Math.random() - 0.5) * 4,
			},
		].slice(-50));
	};

	// Email validation
	const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setEmail(e.target.value);
		setEmailError(EMAIL_REGEX.test(e.target.value) ? "" : "Invalid email address");
	};

	// Form submit
	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!EMAIL_REGEX.test(email)) {
			setEmailError("Invalid email address");
			return;
		}
		// TODO: Handle login logic
		alert("Logged in!");
	};

	return (
		<div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-gray-900 to-gray-800 overflow-hidden">
			{/* Canvas animation background */}
			<canvas
				ref={canvasRef}
				width={480}
				height={320}
				className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[320px] pointer-events-auto"
				style={{ zIndex: 0, filter: "blur(2px)" }}
				onMouseMove={handleMouse}
			/>
			{/* Toggle animation */}
			<div className="absolute top-6 right-6 z-10 flex items-center gap-2">
				<label className="text-white text-sm">Animation</label>
				<button
					className={`px-3 py-1 rounded-full border ${ACCENT} bg-gray-900 text-[#00FFD0] font-semibold transition hover:bg-[#00FFD0] hover:text-black`}
					onClick={() => setAnimOn(v => !v)}
				>
					{animOn ? "On" : "Off"}
				</button>
				<button
					className={`px-3 py-1 rounded-full border border-gray-700 bg-gray-900 text-gray-300 font-semibold transition hover:bg-gray-700`}
					onClick={() => setUseWebcam(v => !v)}
				>
					{useWebcam ? "Webcam" : "Mouse"}
				</button>
			</div>
			{/* Login Card */}
			<motion.div
				initial={{ opacity: 0, y: 40, scale: 0.95 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.6, type: "spring" }}
				className="relative z-10 bg-gradient-to-br from-gray-900 via-gray-800 to-black border-2 border-gray-700 rounded-xl shadow-2xl p-8 w-[350px] flex flex-col items-center"
			>
				<motion.h2
					initial={{ opacity: 0, y: -20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.2 }}
					className="text-2xl font-bold text-white mb-6 tracking-wide"
				>
					Admin Login
				</motion.h2>
				<form className="w-full flex flex-col gap-4" onSubmit={handleSubmit}>
					<div>
						<label className="block text-gray-300 mb-1">Email</label>
						<input
							type="email"
							value={email}
							onChange={handleEmailChange}
							className={`w-full px-3 py-2 rounded-lg bg-gray-900 border ${ACCENT} text-white focus:outline-none focus:ring-2 focus:ring-[#00FFD0]`}
							required
						/>
						{emailError && (
							<span className="text-[#00FFD0] text-xs mt-1">{emailError}</span>
						)}
					</div>
					<div>
						<label className="block text-gray-300 mb-1">Password</label>
						<input
							type="password"
							value={password}
							onChange={e => setPassword(e.target.value)}
							className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-[#00FFD0]"
							required
						/>
					</div>
					<motion.button
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.98 }}
						type="submit"
						className={`mt-4 w-full py-2 rounded-lg bg-[#00FFD0] text-black font-bold text-lg shadow transition hover:bg-[#00bfae]`}
					>
						Login
					</motion.button>
				</form>
				<div className="mt-4 text-xs text-gray-500 text-center">
					Webcam particles require OpenCV.js and camera permission.<br />
					Fallback: mouse-driven particles.
				</div>
			</motion.div>
		</div>
	);
};

export default AdminLogin;

/**
 * --- Instructions for showing this page on button click ---
 * 
 * In your Home page (e.g., Home.tsx or App.tsx):
 * 
 * import React, { useState } from "react";
 * import AdminLogin from "./AdminLogin";
 * 
 * const Home = () => {
 *   const [showLogin, setShowLogin] = useState(false);
 *   return (
 *     <div>
 *       <button onClick={() => setShowLogin(true)}>Admin Login</button>
 *       {showLogin && <AdminLogin />}
 *     </div>
 *   );
 * };
 * export default Home;
 * 
 * --- End Instructions ---
 */
