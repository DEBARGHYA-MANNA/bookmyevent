import { SEED_EVENTS, getSeedEvent } from "@/lib/data";
import OrganizerEvent from "@/components/organizer-event";

export function generateStaticParams() {
  return SEED_EVENTS.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const event = getSeedEvent(id);
  return event ? { title: `Manage — ${event.name}` } : {};
}

export default async function OrganizerEventPage({ params }) {
  const { id } = await params;
  return <OrganizerEvent id={id} />;
}
