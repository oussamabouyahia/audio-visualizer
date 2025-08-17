import Footer from "./components/Footer";
import Header from "./components/Header";
import Visualizer from "./components/Visualizer";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header />
      <main className="max-w-5xl mx-auto px-4 pb-10">
        <Visualizer />
      </main>

      <Footer />
    </div>
  );
}
