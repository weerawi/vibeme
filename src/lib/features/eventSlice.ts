import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { storageService } from "../services/storageService";

export interface Event {
  id?: string;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  bannerUrl: string;
  date: string;
  time: string;
  venue: string;
  category: string;
  createdAt?: string;
}

interface EventState {
  events: Event[];
  loading: boolean;
  error: string | null;
}

const initialState: EventState = {
  events: [],
  loading: false,
  error: null,
};

export const EVENT_CATEGORIES = [
  { value: "musical", label: "Musical" },
  { value: "drama", label: "Drama" },
  { value: "sports", label: "Sports" },
  { value: "conference", label: "Conference" },
] as const;

export const uploadBanner = async (file: File): Promise<string> => {
  const storageRef = ref(storage, `banners/${Date.now()}_${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  return getDownloadURL(snapshot.ref);
};

export const createEvent = createAsyncThunk(
  "events/createEvent",
  async (
    eventData: Omit<Event, "id"> & { bannerFile?: File },
    { rejectWithValue }
  ) => {
    try {
      let bannerUrl = "";

      const tempDocRef = doc(collection(db, "events"));
      const eventId = tempDocRef.id;

      console.log("🔵 Event ID generated:", eventId);
      console.log("🔵 Has banner file:", !!eventData.bannerFile);

      if (eventData.bannerFile) {
        try {
          console.log("🔵 Validating file...");
          storageService.validateImageFile(eventData.bannerFile);

          console.log("🔵 Uploading to storage...");
          bannerUrl = await storageService.uploadEventBanner(
            eventData.bannerFile,
            eventId
          );

          console.log("✅ Banner URL received:", bannerUrl);
        } catch (uploadError: unknown) {
          console.error("❌ Upload error:", uploadError);
          return rejectWithValue(
            (uploadError as Error)?.message || "Failed to upload banner image"
          );
        }
      }

      const user = auth.currentUser;
      if (!user) throw new Error("Not authenticated");


      const eventToSave = {
        name: eventData.name,
        location: eventData.location,
        latitude: eventData.latitude,
        longitude: eventData.longitude,
        date: eventData.date,
        time: eventData.time,
        venue: eventData.venue,
        category: eventData.category,
        bannerUrl: bannerUrl,
        createdBy: user.uid,
        createdAt: new Date().toISOString(),
      };

      console.log("🔵 Saving to Firestore:", eventToSave);

      await setDoc(tempDocRef, eventToSave);

      console.log("✅ Event saved successfully");

      return {
        id: eventId,
        ...eventToSave,
      } as Event;
    } catch (error: unknown) {
      console.error("❌ Create event error:", error);
      return rejectWithValue((error as Error)?.message || "Failed to create event");
    }
  }
);
// export const createEvent = createAsyncThunk(
//   'events/createEvent',
//   async (eventData: Omit<Event, 'id'> & { bannerFile?: File }, { rejectWithValue }) => {
//     try {
//       let bannerUrl = '';

//       // First, create a temporary doc to get an ID
//       const tempDocRef = doc(collection(db, 'events'));
//       const eventId = tempDocRef.id;

//       // Upload banner BEFORE creating the document if file exists
//       if (eventData.bannerFile) {
//         try {
//           storageService.validateImageFile(eventData.bannerFile);
//           bannerUrl = await storageService.uploadEventBanner(
//             eventData.bannerFile,
//             eventId
//           );
//         } catch (uploadError) {
//           console.error('Error uploading banner:', uploadError);
//           return rejectWithValue('Failed to upload banner image');
//         }
//       }

//       // Now create the document with all data including banner URL
//       const eventToSave = {
//         name: eventData.name,
//         location: eventData.location,
//         latitude: eventData.latitude,
//         longitude: eventData.longitude,
//         date: eventData.date,
//         time: eventData.time,
//         venue: eventData.venue,
//         bannerUrl: bannerUrl,
//         createdAt: new Date().toISOString(),
//       };

//       await setDoc(tempDocRef, eventToSave);

//       return {
//         id: eventId,
//         ...eventToSave,
//       } as Event;
//     } catch (error: any) {
//       console.error('Create event error:', error);
//       return rejectWithValue(error.message || 'Failed to create event');
//     }
//   }
// );

export const fetchEvents = createAsyncThunk("events/fetchAll", async () => {
  const querySnapshot = await getDocs(collection(db, "events"));
  const events: Event[] = [];
  querySnapshot.forEach((doc) => {
    events.push({ id: doc.id, ...doc.data() } as Event);
  });
  return events;
});

export const deleteEvent = createAsyncThunk(
  "events/deleteEvent",
  async (id: string, { getState, rejectWithValue }) => {
    try {
      // Get event to find banner URL
      const state = getState() as { events: { events: Event[] } };
      const event = state.events.events.find((e) => e.id === id);

      // Delete banner from storage if exists
      if (event?.bannerUrl) {
        await storageService.deleteEventBanner(event.bannerUrl);
      }

      // Delete event document
      await deleteDoc(doc(db, "events", id));
      return id;
    } catch (error: unknown) {
      return rejectWithValue((error as Error)?.message);
    }
  }
);

export const updateEvent = createAsyncThunk(
  "events/updateEvent",
  async (
    {
      id,
      eventData,
    }: {
      id: string;
      eventData: Partial<Omit<Event, "id">> & { bannerFile?: File };
    },
    { getState, rejectWithValue }
  ) => {
    try {
      let bannerUrl = eventData.bannerUrl || "";

      // Upload new banner if file provided
      if (eventData.bannerFile) {
        try {
          storageService.validateImageFile(eventData.bannerFile);

          // Delete old banner if exists
          const state = getState() as { events: { events: Event[] } };
          const existingEvent = state.events.events.find((e) => e.id === id);
          if (existingEvent?.bannerUrl) {
            await storageService.deleteEventBanner(existingEvent.bannerUrl);
          }

          bannerUrl = await storageService.uploadEventBanner(
            eventData.bannerFile,
            id
          );
        } catch (uploadError: unknown) {
          return rejectWithValue(
            (uploadError as Error)?.message || "Failed to upload banner"
          );
        }
      }

      const updateData = {
        ...eventData,
        bannerUrl,
        updatedAt: new Date().toISOString(),
      };

      // Remove bannerFile from data to save
      delete (updateData as Record<string, unknown>).bannerFile;

      await updateDoc(doc(db, "events", id), updateData);

      return { id, ...updateData } as Event;
    } catch (error: unknown) {
      return rejectWithValue((error as Error)?.message || "Failed to update event");
    }
  }
);

const eventSlice = createSlice({
  name: "events",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(updateEvent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.events.findIndex((e) => e.id === action.payload.id);
        if (index !== -1) {
          state.events[index] = { ...state.events[index], ...action.payload };
        }
      })
      .addCase(updateEvent.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || "Failed to update event";
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.events = action.payload;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.events = state.events.filter(
          (event) => event.id !== action.payload
        );
      });
  },
});

export const { clearError } = eventSlice.actions;
export default eventSlice.reducer;
