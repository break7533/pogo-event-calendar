import { HomePage } from "../../pages/HomePage.tsx";

export function meta() {
  return [
    { title: "GO Field Guide" },
    { name: "description", content: "Unofficial Pokémon GO weekly briefing and event calendar." },
  ];
}

export default function Home() {
  return <HomePage />;
}
