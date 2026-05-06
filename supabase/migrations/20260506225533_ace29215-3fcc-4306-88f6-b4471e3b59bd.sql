
-- Roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Categories
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Categories viewable by all" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Admins manage categories" ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Movies
CREATE TABLE public.movies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  poster_url TEXT,
  backdrop_url TEXT,
  video_url TEXT NOT NULL,
  duration_minutes INT,
  release_year INT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Movies viewable by authenticated" ON public.movies FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage movies" ON public.movies FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed categories
INSERT INTO public.categories (name, slug) VALUES
  ('Action', 'action'),
  ('Animation', 'animation'),
  ('Sci-Fi', 'sci-fi'),
  ('Documentaire', 'documentaire'),
  ('Court-métrage', 'court-metrage');

-- Seed sample movies (open source videos)
INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'Big Buck Bunny', 'Un lapin géant et bienveillant prend sa revanche sur trois rongeurs cruels qui ont tué ses amis à plumes. Un classique de l''animation libre.',
  'https://peach.blender.org/wp-content/uploads/poster_bunny_big.jpg',
  'https://peach.blender.org/wp-content/uploads/bbb-splash.png',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  10, 2008, id, true FROM public.categories WHERE slug='animation';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'Sintel', 'Une jeune femme nommée Sintel cherche désespérément son ami dragon perdu, Scales. Une épopée fantastique émouvante.',
  'https://durian.blender.org/wp-content/uploads/2010/05/sintel_poster.jpg',
  'https://durian.blender.org/wp-content/uploads/2010/06/01_thom_celia_bridge.jpg',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  15, 2010, id, true FROM public.categories WHERE slug='animation';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'Tears of Steel', 'Dans un futur dystopique, un groupe de guerriers et de scientifiques se rassemblent dans un Amsterdam destroy pour empêcher les robots d''envahir la Terre.',
  'https://mango.blender.org/wp-content/gallery/4k-renders/01_thom_celia_bridge.jpg',
  'https://mango.blender.org/wp-content/uploads/2013/05/01_thom_celia_bridge.jpg',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  12, 2012, id, false FROM public.categories WHERE slug='sci-fi';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'Elephants Dream', 'Deux personnages explorent une étrange machinerie surréaliste dans le tout premier film d''animation libre.',
  'https://orange.blender.org/wp-content/themes/orange/images/media/gallery/s1_proog.jpg',
  'https://orange.blender.org/wp-content/themes/orange/images/media/gallery/s6_robotsondesk.jpg',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  11, 2006, id, false FROM public.categories WHERE slug='animation';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'For Bigger Blazes', 'Un court-métrage spectaculaire mettant en scène des incendies grandioses.',
  'https://images.unsplash.com/photo-1492551557933-34265f7af79e?w=600',
  'https://images.unsplash.com/photo-1492551557933-34265f7af79e?w=1600',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  3, 2014, id, false FROM public.categories WHERE slug='court-metrage';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'For Bigger Escapes', 'Adrenaline et évasions à couper le souffle dans ce court-métrage d''action.',
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=600',
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1600',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  3, 2014, id, false FROM public.categories WHERE slug='action';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'For Bigger Fun', 'Un voyage joyeux et coloré à travers des paysages incroyables.',
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=600',
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1600',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  3, 2014, id, false FROM public.categories WHERE slug='court-metrage';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'For Bigger Joyrides', 'Une escapade automobile pleine de sensations fortes.',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  3, 2014, id, false FROM public.categories WHERE slug='action';

INSERT INTO public.movies (title, description, poster_url, backdrop_url, video_url, duration_minutes, release_year, category_id, featured)
SELECT 'For Bigger Meltdowns', 'Un documentaire visuel intense sur les phénomènes naturels extrêmes.',
  'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=600',
  'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=1600',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  3, 2014, id, false FROM public.categories WHERE slug='documentaire';
