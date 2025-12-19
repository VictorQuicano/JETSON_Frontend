import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import "./App.css";
import Sensors from "./components/Sensors";
import RobotActions from "./components/Actions";

function App() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Sensors />
      <RobotActions />
    </div>
  );
}

export default App;
