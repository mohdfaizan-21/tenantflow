import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { Login } from "./Login";
import { Console } from "./Workspace";
import "./style.css";
function App() {
  const [token, setToken] = useState(""),
    [notice, setNotice] = useState("");
  const exit = useCallback((msg = "") => {
    setToken("");
    setNotice(msg);
  }, []);
  return token ? (
    <Console key={token} token={token} onExit={exit} />
  ) : (
    <Login notice={notice} onLogin={setToken} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
