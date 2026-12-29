import { SEED_EVENTS, getSeedEvent } from "@/lib/data";
import EventDetail from "@/components/event-detail";

export function generateStaticParams() {
  return SEED_EVENTS.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const event = getSeedEvent(id);
  return event ? { title: event.name, description: event.tagline } : {};
}

export default async function EventPage({ params }) {
  const { id } = await params;
  return <EventDetail id={id} />;
}
