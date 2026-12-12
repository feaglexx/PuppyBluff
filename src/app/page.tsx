import { redirect } from "next/navigation";
import version from "../../release/VERSION?raw";
export default function Home(){ redirect('/'+version.trim()+'/') }
