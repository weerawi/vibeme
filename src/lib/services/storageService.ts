import { storage } from "@/lib/firebase";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

export const storageService = {
  /**
   * Upload event banner image
   * @param file - Image file to upload
   * @param eventId - Event ID for unique path
   * @returns Download URL of uploaded image
   */
  async uploadEventBanner(file: File, eventId: string): Promise<string> {
    try {
      console.log("🔵 Starting upload...", {
        fileName: file.name,
        size: file.size,
        eventId,
      });

      const timestamp = Date.now();
      const filename = `${timestamp}_${file.name}`;
      const storagePath = `events/${eventId}/banner/${filename}`;

      console.log("🔵 Storage path:", storagePath);

      // Create storage reference
      const storageRef = ref(storage, storagePath);

      console.log("🔵 Uploading file...");

      // Upload file
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: file.type,
      });

      console.log("✅ Upload successful:", snapshot);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);

      console.log("✅ Download URL:", downloadURL);

      return downloadURL;
    } catch (error) {
      console.error("❌ Error uploading banner:", error);
      throw new Error("Failed to upload banner image");
    }
  },

  /**
   * Delete event banner image
   * @param bannerUrl - Full URL of the banner to delete
   */
  async deleteEventBanner(bannerUrl: string): Promise<void> {
    try {
      if (!bannerUrl) return;

      // Extract path from URL
      const storageRef = ref(storage, bannerUrl);
      await deleteObject(storageRef);
    } catch (error) {
      console.error("Error deleting banner:", error);
      // Don't throw error, as banner might already be deleted
    }
  },

  /**
   * Validate image file
   * @param file - File to validate
   * @returns true if valid, throws error if invalid
   */
  validateImageFile(file: File): boolean {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        "Invalid file type. Only JPG, PNG, and WebP are allowed."
      );
    }

    if (file.size > maxSize) {
      throw new Error("File size exceeds 5MB limit.");
    }

    return true;
  },
};
