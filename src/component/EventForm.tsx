"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import dynamic from "next/dynamic";
import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Upload,
  MapPin,
  Clock,
  Building,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { createEvent, EVENT_CATEGORIES } from "@/lib/features/eventSlice";
import Image from "next/image";
import {
  clearTempLocation,
  confirmLocation,
} from "@/lib/features/locationSlice";
import { toast } from "sonner";
import { storageService } from "@/lib/services/storageService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MapPicker = dynamic(() => import("./MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] w-full bg-gray-100 animate-pulse rounded-lg" />
  ),
});

const formSchema = z.object({
  name: z.string().min(2, "Event name must be at least 2 characters"),
  date: z.date({
    message: "Event date is required",
  }),
  time: z.string().min(1, "Event time is required"),
  venue: z.string().min(2, "Venue must be at least 2 characters"),
  category: z.string().min(1, "Category is required"),
  bannerFile: z.instanceof(File).optional().or(z.undefined()),
});

export default function EventForm() {
  const dispatch = useAppDispatch();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const { tempLocation, isLocationSelected, confirmedLocation } =
    useAppSelector((state) => state.location);

  const handleConfirmLocation = () => {
    if (tempLocation) {
      dispatch(confirmLocation());
      toast.success("Location confirmed!");
    }
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      venue: "",
      time: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!isLocationSelected || !confirmedLocation) {
      toast.error("Error", {
        description: "Please select and confirm a location on the map",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      const resultAction = await dispatch(
        createEvent({
          name: values.name,
          venue: values.venue,
          date: format(values.date, "yyyy-MM-dd"),
          time: values.time,
          category: values.category,
          bannerUrl: "",
          bannerFile: values.bannerFile,
          latitude: confirmedLocation.lat,
          longitude: confirmedLocation.lng,
          location: confirmedLocation.address,
        })
      );

      // Check if the action was rejected
      if (createEvent.rejected.match(resultAction)) {
        throw new Error(
          (resultAction.payload as string) || "Failed to create event"
        );
      }

      toast.success("Success!", {
        description: "Event created successfully",
      });

      form.reset();
      setBannerPreview(null);
      dispatch(clearTempLocation());
    } catch (error: unknown) {
      console.error("Submit error:", error);
      toast.error("Error", {
        description: (error as Error)?.message || "Failed to create event",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        // Validate file before setting
        storageService.validateImageFile(file);

        form.setValue("bannerFile", file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setBannerPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } catch (error: unknown) {
        toast.error("Invalid file", {
          description: (error as Error)?.message,
        });
      }
    }
  };

  return (
    <Card className="w-full max-w-7xl mx-auto h-screen">
      <CardHeader>
        <CardTitle className="text-2xl">Create New Event</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left column - Form fields */}
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Summer Music Festival"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="venue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Venue</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Building className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Convention Center"
                              className="pl-8"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {EVENT_CATEGORIES.map((cat) => (
                              <SelectItem key={cat.value} value={cat.value}>
                                {cat.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Event Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date(new Date().setHours(0, 0, 0, 0))
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="time"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Time</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Clock className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input type="time" className="pl-8" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="bannerFile"
                  render={() => (
                    <FormItem>
                      <FormLabel>Event Banner</FormLabel>
                      <FormControl>
                        <div className="space-y-4">
                          <div className="flex items-center gap-4">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={handleFileChange}
                              className="hidden"
                              id="banner-upload"
                            />
                            <label
                              htmlFor="banner-upload"
                              className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Choose Banner Image
                            </label>
                          </div>
                          {bannerPreview && (
                            <div className="relative w-full h-48 rounded-lg overflow-hidden border">
                              <Image
                                src={bannerPreview}
                                alt="Banner preview"
                                fill
                                className="object-cover"
                              />
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormDescription>
                        Upload a banner image for your event (JPG, PNG, max 5MB)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Selected Location
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Click on map to select location"
                      value={tempLocation?.address || ""}
                      readOnly
                      className="bg-muted flex-1"
                    />
                    <Button
                      type="button"
                      onClick={handleConfirmLocation}
                      disabled={!tempLocation || isLocationSelected}
                      variant="outline"
                    >
                      {isLocationSelected ? "Confirmed" : "Confirm"}
                    </Button>
                  </div>
                  {isLocationSelected && confirmedLocation && (
                    <p className="text-sm text-green-600">
                      ✓ Location confirmed: {confirmedLocation.address}
                    </p>
                  )}
                  {!isLocationSelected && (
                    <p className="text-sm text-muted-foreground">
                      Search or click on map, then click &quot;Confirm&quot;
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || !isLocationSelected}
                >
                  {isSubmitting ? "Creating Event..." : "Create Event"}
                </Button>
              </div>

              {/* Right column - Map */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <h3 className="text-lg font-semibold">Event Location</h3>
                </div>

                <div className="h-[500px]">
                  <MapPicker
                    initialLat={tempLocation?.lat || 6.93194}
                    initialLng={tempLocation?.lng || 79.84778}
                    mapId="event-map"
                  />
                </div>
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
