import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            "@": "/src",
        },
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    "vendor-react": ["react", "react-dom", "react-router-dom"],
                    "vendor-motion": ["motion"],
                    "vendor-gsap": ["gsap"],
                    "vendor-data": ["@tanstack/react-query", "axios", "zustand"],
                },
            },
        },
    },
    server: {
        proxy: {
            "/api": "http://localhost:8000",
            "/uploads": "http://localhost:8000",
        },
    },
});
