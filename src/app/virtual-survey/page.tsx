import { redirect } from "next/navigation";

// The self-serve survey (OpenQuote) is retired — the team now sends each
// customer a virtual survey link. Old links, emails and search results that
// still point here go to the contact page.
export default function VirtualSurveyPage() {
  redirect("/contact-us");
}
