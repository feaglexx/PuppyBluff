import { redirect } from "next/navigation";
import version from "../VERSION?raw";
export default function Home(){ redirect('/'+version.trim()+'/') }
