import { useLocalSearchParams } from 'expo-router';

import { EventsScreen } from '../screens/EventsScreen';

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function EventsRoute() {
  const params = useLocalSearchParams<{ eventId?: string; cameraId?: string }>();
  return (
    <EventsScreen
      focus={{ eventId: one(params.eventId), cameraId: one(params.cameraId) }}
    />
  );
}
