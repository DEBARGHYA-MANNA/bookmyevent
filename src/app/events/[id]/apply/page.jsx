import { SEED_EVENTS, getSeedEvent } from "@/lib/data";
import ApplyEntry from "@/components/apply-entry";

export function generateStaticParams() {
  return SEED_EVENTS.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const event = getSeedEvent(id);
  return event ? { title: `Apply — ${event.name}` } : {};
}

export default async function ApplyPage({ params }) {
  const { id } = await params;
  return <ApplyEntry id={id} />;
}
