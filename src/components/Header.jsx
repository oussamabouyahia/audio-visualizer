import React from "react";

const Header = () => {
  return (
    <header className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
        Music Visualizer
      </h1>
      <p className="text-slate-400 mt-1">
        Upload an audio file and watch the visuals react in real time.
      </p>
    </header>
  );
};

export default Header;
