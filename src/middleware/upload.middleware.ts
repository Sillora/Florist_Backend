import multer from 'multer';

const storage = multer.memoryStorage();
export const uploadSingleImage = multer({ 
  storage: storage, 
  limits: { fileSize: 5 * 1024 * 1024 } // Maksimal 5MB
}).single('image');