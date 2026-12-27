-- Supabase Seed Data for NutriMind AI Demo
-- Realistic meal history, biometrics, water logs, weight logs, ingredients, and recipes.

DO $$
DECLARE
  demo_user_id UUID := '00000000-0000-0000-0000-000000000001';
BEGIN
  -- 1. Create or update profile
  INSERT INTO public.profiles (
    id,
    display_name,
    sex,
    age,
    height_cm,
    weight_kg,
    activity_level,
    goal,
    diet,
    bmr_kcal,
    tdee_kcal,
    target_kcal,
    target_protein_g,
    target_carbs_g,
    target_fat_g,
    target_fiber_g,
    target_water_ml,
    onboarded_at
  ) VALUES (
    demo_user_id,
    'Samira K.',
    'female',
    28,
    168,
    64.5,
    'moderate',
    'recomp',
    'Mediterranean',
    1420,
    2200,
    2050,
    140,
    205,
    68,
    32,
    2500,
    now() - interval '30 days'
  )
  ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    target_kcal = EXCLUDED.target_kcal,
    target_protein_g = EXCLUDED.target_protein_g,
    target_carbs_g = EXCLUDED.target_carbs_g,
    target_fat_g = EXCLUDED.target_fat_g;

  -- 2. Clear old demo data for clean re-seeding
  DELETE FROM public.meal_logs WHERE user_id = demo_user_id;
  DELETE FROM public.water_logs WHERE user_id = demo_user_id;
  DELETE FROM public.weight_logs WHERE user_id = demo_user_id;
  DELETE FROM public.ingredients WHERE user_id = demo_user_id;
  DELETE FROM public.recipes WHERE user_id = demo_user_id;

  -- 3. Realistic 7-day meal logs
  -- Day 0 (today)
  INSERT INTO public.meal_logs (user_id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, items, warnings)
  VALUES
  (demo_user_id, now() - interval '6 hours', 'Rolled oats with Greek yogurt, chia seeds and blueberries', 88, 460, 28, 62, 11, 9,
   '[{"name": "Rolled oats", "grams": 60, "kcal": 225, "protein_g": 8, "carbs_g": 40, "fat_g": 4, "fiber_g": 6, "confidence": 92},
     {"name": "0% Greek yogurt", "grams": 150, "kcal": 90, "protein_g": 15, "carbs_g": 6, "fat_g": 0, "fiber_g": 0, "confidence": 96},
     {"name": "Chia seeds", "grams": 15, "kcal": 73, "protein_g": 3, "carbs_g": 6, "fat_g": 5, "fiber_g": 5, "confidence": 88},
     {"name": "Fresh blueberries", "grams": 80, "kcal": 46, "protein_g": 1, "carbs_g": 12, "fat_g": 0, "fiber_g": 2, "confidence": 94}]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '2 hours', 'Grilled chicken breast with quinoa and steamed broccoli', 92, 580, 52, 54, 14, 8,
   '[{"name": "Chicken breast", "grams": 180, "kcal": 297, "protein_g": 45, "carbs_g": 0, "fat_g": 6, "fiber_g": 0, "confidence": 95},
     {"name": "Cooked quinoa", "grams": 140, "kcal": 168, "protein_g": 6, "carbs_g": 30, "fat_g": 3, "fiber_g": 4, "confidence": 91},
     {"name": "Steamed broccoli", "grams": 150, "kcal": 52, "protein_g": 4, "carbs_g": 10, "fat_g": 1, "fiber_g": 4, "confidence": 97},
     {"name": "Olive oil drizzle", "grams": 7, "kcal": 62, "protein_g": 0, "carbs_g": 0, "fat_g": 7, "fiber_g": 0, "confidence": 80}]'::jsonb, '[]'::jsonb);

  -- Day -1
  INSERT INTO public.meal_logs (user_id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, items, warnings)
  VALUES
  (demo_user_id, now() - interval '1 day 5 hours', 'Sourdough toast with poached eggs, avocado and tomato', 84, 510, 24, 46, 26, 7, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '1 day 1 hour', 'Lentil soup with mixed green salad and olive oil dressing', 90, 480, 26, 68, 12, 16, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '20 hours', 'Baked wild salmon fillet with roasted sweet potato and asparagus', 94, 640, 46, 52, 24, 7, '[]'::jsonb, '[]'::jsonb);

  -- Day -2
  INSERT INTO public.meal_logs (user_id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, items, warnings)
  VALUES
  (demo_user_id, now() - interval '2 days 6 hours', 'Protein smoothie with whey, spinach, banana, and almond milk', 82, 390, 34, 44, 8, 5, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '2 days 2 hours', 'Turkey breast wrap with hummus and crunchy bell peppers', 78, 540, 38, 56, 18, 6, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '1 day 19 hours', 'Tofu and vegetable stir-fry with brown rice', 86, 560, 28, 72, 18, 9, '[]'::jsonb, '[]'::jsonb);

  -- Day -3
  INSERT INTO public.meal_logs (user_id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, items, warnings)
  VALUES
  (demo_user_id, now() - interval '3 days 6 hours', 'Omelette with feta, baby spinach, and cherry tomatoes', 88, 420, 26, 8, 30, 3, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '3 days 2 hours', 'Tuna salad with chickpeas, cucumber, and lemon-tahini', 89, 580, 48, 48, 18, 11, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '2 days 20 hours', 'Grass-fed beef steak with roasted zucchini and baby potatoes', 85, 680, 50, 45, 28, 5, '[]'::jsonb, '[]'::jsonb);

  -- Day -4
  INSERT INTO public.meal_logs (user_id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, items, warnings)
  VALUES
  (demo_user_id, now() - interval '4 days 6 hours', 'Greek yogurt bowl with walnuts, honey, and sliced pear', 82, 450, 22, 54, 18, 5, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '4 days 2 hours', 'Grilled halloumi and bulgur salad with mint and parsley', 80, 610, 25, 64, 28, 8, '[]'::jsonb, '[]'::jsonb),
  (demo_user_id, now() - interval '3 days 20 hours', 'Moroccan chicken tagine with carrots, peas and couscous', 88, 620, 44, 68, 16, 7, '[]'::jsonb, '[]'::jsonb);

  -- 4. Water logs (past 3 days)
  INSERT INTO public.water_logs (user_id, amount_ml, logged_at)
  VALUES
  (demo_user_id, 350, now() - interval '7 hours'),
  (demo_user_id, 500, now() - interval '5 hours'),
  (demo_user_id, 400, now() - interval '3 hours'),
  (demo_user_id, 500, now() - interval '1 hour'),
  (demo_user_id, 500, now() - interval '1 day 7 hours'),
  (demo_user_id, 500, now() - interval '1 day 4 hours'),
  (demo_user_id, 500, now() - interval '1 day 1 hour'),
  (demo_user_id, 500, now() - interval '1 day 20 hours');

  -- 5. Weight logs (weekly progression showing steady progress)
  INSERT INTO public.weight_logs (user_id, weight_kg, logged_at)
  VALUES
  (demo_user_id, 65.8, now() - interval '28 days'),
  (demo_user_id, 65.4, now() - interval '21 days'),
  (demo_user_id, 65.0, now() - interval '14 days'),
  (demo_user_id, 64.7, now() - interval '7 days'),
  (demo_user_id, 64.5, now() - interval '1 day');

  -- 6. Pantry ingredients
  INSERT INTO public.ingredients (user_id, name, quantity, unit, category)
  VALUES
  (demo_user_id, 'Chicken breast', 600, 'g', 'protein'),
  (demo_user_id, 'Greek yogurt 0%', 500, 'g', 'dairy'),
  (demo_user_id, 'Baby spinach', 200, 'g', 'produce'),
  (demo_user_id, 'Rolled oats', 800, 'g', 'grain'),
  (demo_user_id, 'Quinoa', 400, 'g', 'grain'),
  (demo_user_id, 'Extra virgin olive oil', 750, 'ml', 'pantry'),
  (demo_user_id, 'Eggs', 10, 'units', 'dairy'),
  (demo_user_id, 'Chia seeds', 250, 'g', 'pantry'),
  (demo_user_id, 'Canned chickpeas', 400, 'g', 'pantry');

  -- 7. Recipes with weekly plan assignments
  INSERT INTO public.recipes (user_id, title, summary, est_kcal, est_protein_g, est_carbs_g, est_fat_g, planned_day, planned_slot, ingredients, instructions)
  VALUES
  (demo_user_id, 'Warm Quinoa & Herb Bowl with Poached Eggs',
   'High-protein vegetarian breakfast packed with iron, slow carbs, and healthy fats.',
   460, 24, 48, 18, 'Mon', 'Breakfast',
   '["Cooked quinoa: 120g", "Eggs: 2", "Spinach: 50g", "Olive oil: 1 tsp"]'::jsonb,
   '["Warm quinoa with spinach in a skillet", "Poach two eggs in simmering water for 3 min", "Top quinoa with eggs and a drizzle of olive oil"]'::jsonb),
  (demo_user_id, 'Lemon-Oregano Chicken with Steamed Greens',
   'Lean meal prep staple with clean macros and high micronutrient density.',
   540, 48, 32, 16, 'Mon', 'Lunch',
   '["Chicken breast: 180g", "Broccoli: 150g", "Sweet potato: 120g", "Lemon: 0.5"]'::jsonb,
   '["Grill marinated chicken for 6 min per side", "Steam broccoli until tender-crisp", "Serve with roasted sweet potato wedges"]'::jsonb),
  (demo_user_id, 'Pan-Seared Salmon with Asparagus & Garlic Rice',
   'Rich in omega-3 fatty acids, magnesium, and bioavailable protein.',
   620, 44, 46, 24, 'Mon', 'Dinner',
   '["Wild salmon fillet: 170g", "Asparagus: 120g", "Jasmine rice: 100g", "Garlic: 2 cloves"]'::jsonb,
   '["Sear salmon skin-side down for 4 min, flip and finish 3 min", "Sauté asparagus with garlic", "Serve over warm rice"]'::jsonb),
  (demo_user_id, 'Mediterranean Chickpea & Tuna Bowl',
   'No-cook high-satiety lunch rich in prebiotic fiber and clean protein.',
   510, 42, 44, 14, 'Tue', 'Lunch',
   '["Canned tuna: 130g", "Chickpeas: 150g", "Cucumber: 80g", "Olive oil: 10ml"]'::jsonb,
   '["Rinse chickpeas and flake tuna into a bowl", "Dice cucumber and toss with olive oil, lemon, salt and sumac"]'::jsonb);

END $$;

