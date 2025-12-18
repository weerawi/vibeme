'use client';

import EditEventDialog from '@/component/EditEventDialog';
import EventForm from '@/component/EventForm';
import EventsList from '@/component/EventsList';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'; 
import { CalendarDays, Plus } from 'lucide-react';
import { useState } from 'react';
import { Event } from '@/lib/features/eventSlice';

export default function Dashboard() {
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Event Dashboard</h1>
          {/* <p className="text-gray-600">Manage and publish your events</p> */}
        </div>

        <Tabs defaultValue="create" className="space-y-1 ">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Event
            </TabsTrigger>
            <TabsTrigger value="list" className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              All Events
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="create" className="space-y-4">
            <EventForm />
          </TabsContent>
          
          <TabsContent value="list" className="space-y-4">
            <EventsList onEdit={(event) => setEditingEvent(event)} />
            <EditEventDialog
              event={editingEvent}
              open={!!editingEvent}
              onOpenChange={(open) => !open && setEditingEvent(null)}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}