UPDATE storage.buckets
SET file_size_limit = 53687091200
WHERE id = 'videos';

UPDATE storage.buckets
SET file_size_limit = 104857600
WHERE id = 'posters';