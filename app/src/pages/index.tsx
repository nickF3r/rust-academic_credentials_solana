import type { NextPage } from "next";
import dynamic from "next/dynamic";

const Dashboard = dynamic(() => import("../components/Dashboard"), {
  ssr: false,
  loading: () => (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      height: "100vh", background: "#0b0f14", color: "#7a8fa8", fontSize: 14
    }}>
      Cargando AcadChain...
    </div>
  ),
});

const Home: NextPage = () => <Dashboard />;
export default Home;
