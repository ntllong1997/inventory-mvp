-- ============================================================
-- Migration 002: Real inventory categories & items
-- Run AFTER schema.sql (which sets up tables & RLS)
--
-- Sources: inventory_items_rows_1.csv, inventory_items_rows_2.csv,
--          inventory_items_rows.csv  (deduplicated, first UUID kept)
-- ============================================================

-- Clear placeholder seed data from schema.sql
DELETE FROM recipe_ingredients;
DELETE FROM recipes;
DELETE FROM inventory_items;
DELETE FROM inventory_categories;

-- ============================================================
-- Real categories (from actual inventory)
-- ============================================================
INSERT INTO inventory_categories (name, color, sort_order) VALUES
  ('Toppings (Boba / Jelly)', '#EC4899', 1),
  ('Tea & Powders',           '#8B5CF6', 2),
  ('Syrups',                  '#14B8A6', 3),
  ('Dairy & Creamers',        '#60A5FA', 4),
  ('Meat & Cheese',           '#DC2626', 5),
  ('Fruits & Produce',        '#22C55E', 6),
  ('Dry Ingredients',         '#EAB308', 7),
  ('Sauces & Condiments',     '#EF4444', 8),
  ('Snacks & Desserts',       '#F97316', 9),
  ('Packaging',               '#6B7280', 10),
  ('Cleaning Supplies',       '#10B981', 11),
  ('Drinks',                  '#3B82F6', 12);

-- ============================================================
-- Helper: category ID lookup
-- ============================================================
-- All items inserted via SELECT to resolve category_id by name.

INSERT INTO inventory_items (id, name, category_id, unit, current_quantity, cost_per_unit, min_stock_threshold, active)
SELECT
  item.id::uuid,
  item.name,
  cat.id,
  item.unit,
  0,   -- current_quantity: update after first count
  0,   -- cost_per_unit: owner can fill in
  0,   -- min_stock_threshold: set as needed
  true
FROM (VALUES

  -- ── Toppings (Boba / Jelly) ───────────────────────────────
  ('57990f5a-77b8-47e9-99d7-00f56b23ce10', 'Rainbow Jelly - BT',                       'Toppings (Boba / Jelly)', 'bag'),
  ('3ddf9e6b-bc56-49b3-8d7f-4e29b003d14c', 'Lychee Jelly',                             'Toppings (Boba / Jelly)', 'bag'),
  ('6732b095-5b69-4873-9495-02f1e44134d6', 'Coconut Jelly',                            'Toppings (Boba / Jelly)', 'bag'),
  ('31ef82e3-dea8-492f-aedb-b5dc9e24c138', 'Crystal Boba',                             'Toppings (Boba / Jelly)', 'bag'),
  ('7ed6eea6-ea35-4b27-a401-6743872904b2', 'Strawberry Topping',                       'Toppings (Boba / Jelly)', 'can'),
  ('16550fd1-5d5b-4480-8ca3-878209648e19', 'Mango Topping',                            'Toppings (Boba / Jelly)', 'can'),
  ('d9098360-3408-4c4a-b4dc-4ef85f7a6a1b', 'Blueberry Topping',                       'Toppings (Boba / Jelly)', 'can'),
  ('1b6b7c4e-4f5c-4e95-a893-ec0994752a72', 'Lychee Topping',                          'Toppings (Boba / Jelly)', 'can'),
  ('cab065fa-46ce-48f4-91e8-d3bc123e7d49', 'Kiwi Topping',                             'Toppings (Boba / Jelly)', 'can'),
  ('d1a006a1-02af-4099-a22d-7172d7a5ebad', 'Peach Topping',                            'Toppings (Boba / Jelly)', 'can'),
  ('ea5644f6-a18d-4162-9607-bee6b018f732', 'Tapioca Pearls (Chewy) - Case of 6',       'Toppings (Boba / Jelly)', 'case'),

  -- ── Tea & Powders ─────────────────────────────────────────
  ('aeeb6bc4-0b7e-4794-850d-9c1799e6aec9', 'Thai Green Tea',                           'Tea & Powders', 'bag'),
  ('8136425f-270f-4186-accf-67372614b756', 'Thai Red Tea',                             'Tea & Powders', 'bag'),
  ('3560f063-01a8-46a6-8796-32458039623b', 'Blue Tea Butterfly Pea Flower Tea 100ct',  'Tea & Powders', 'box'),
  ('b0984031-a304-4ee9-88a3-13ead269ecad', 'Big Train Cookies N Cream Blended Creme 3.5lb', 'Tea & Powders', 'unit'),
  ('8f2744ec-ddba-4a5d-8083-760440d72ba4', 'Matcha',                                   'Tea & Powders', 'unit'),
  ('6e1feeb8-768f-4aa8-b216-eb9bbe1d8f05', 'Non-Dairy Creamer (Case of 10 bags)',      'Tea & Powders', 'case'),
  ('b1bd6037-b208-4901-b820-6f0e604d3728', 'Black Tea',                                'Tea & Powders', 'bag'),
  ('67296469-34d6-42ff-abd4-1a992ec2ce30', 'Jasmine Green Tea',                        'Tea & Powders', 'bag'),
  ('a01b1039-3c1d-4616-97a3-42873a60a402', 'Milk Tea Powder',                          'Tea & Powders', 'bag'),
  ('4ceb983f-658e-44a9-adc3-bb3196bd6419', 'Honeydew Powder',                          'Tea & Powders', 'bag'),
  ('7d259c54-d770-49c3-a53a-c1047b6ec51f', 'Coconut Powder',                           'Tea & Powders', 'bag'),
  ('ca4bca18-ad79-4bed-a509-a5b8af6b205c', 'Egg Pudding Powder',                       'Tea & Powders', 'bag'),
  ('77bb62c6-fe38-47fb-94a6-cb6f7e999409', 'Taro Powder 2.2 lbs',                      'Tea & Powders', 'bag'),

  -- ── Syrups ────────────────────────────────────────────────
  ('1b783424-c25c-4d58-bf40-ca405819aa6f', 'Strawberry Syrup (Teazone)',               'Syrups', 'bottle'),
  ('263a3462-631c-4b28-b1a0-927d956bdbcb', 'Strawberry Syrup (Bossen)',                'Syrups', 'bottle'),
  ('094b8e58-b3c8-4812-92c6-456ce54a9416', 'Rose Syrup',                               'Syrups', 'bottle'),
  ('22f1ad3b-2b30-41e6-bdf3-e01aafad34c5', 'Passionfruit Syrup',                       'Syrups', 'bottle'),
  ('f3a53a12-2834-4c18-8918-0818748d8b0e', 'Peach Syrup',                              'Syrups', 'bottle'),
  ('e530e3e4-0f4a-4372-bb45-9c4b3746b757', 'Pineapple Syrup',                          'Syrups', 'bottle'),
  ('1144d48c-0723-41b3-bbe1-a5e2b24ffca2', 'Lychee Syrup',                             'Syrups', 'bottle'),
  ('8d90ee0f-3950-469e-b8da-9920d2b97cab', 'Honeydew Syrup',                           'Syrups', 'bottle'),
  ('07727960-dfeb-43d7-a206-6dee1d387492', 'Grape Syrup',                              'Syrups', 'bottle'),
  ('6265dcd8-e67c-4579-b179-354fde64fa7f', 'Red Guava Syrup',                          'Syrups', 'bottle'),
  ('a13b4ab2-d67b-4db1-9dfb-431c4c3d1fc1', 'Lemon Syrup',                              'Syrups', 'bottle'),
  ('691daf6c-424f-4b12-a68c-6e0d5483582d', 'Kumquat Syrup',                            'Syrups', 'bottle'),
  ('6a940e07-0b2b-4b5c-a3d3-5a2bced5f8f2', 'Tropical Syrup 64oz',                     'Syrups', 'bottle'),
  ('e9c3856b-4305-4646-8b05-90406cbf98bc', 'Banana Syrup',                             'Syrups', 'bottle'),
  ('66a41c88-174e-430d-a8c8-00bc4dacf15b', 'Hershey Syrup (Jug)',                      'Syrups', 'jug'),
  ('39cbdddf-3be4-415f-99c1-3f66fb7e6a31', 'Strawberry Jam',                           'Syrups', 'jar'),
  ('a7248219-861a-4a84-8434-65ba1b82c154', 'Mango Jam',                                'Syrups', 'jar'),
  ('2e1d577d-c824-4211-80a5-6d88dcb47ce3', 'Passion Fruit Jam',                        'Syrups', 'jar'),
  ('a304be3e-1062-4a77-a99f-3f2d0fb91bf5', 'Mango Syrup',                              'Syrups', 'bottle'),
  ('27048e8c-d62e-44c9-8d54-02969246bddf', 'Torani Vanilla (750mL - 12/Case)',         'Syrups', 'case'),
  ('3d59a985-5639-4110-8909-0db8129d11b6', 'Concentrated Dark Brown Sugar Sauce 3.7L', 'Syrups', 'bottle'),

  -- ── Dairy & Creamers ──────────────────────────────────────
  ('1623b220-348c-4b44-aa0b-d88317cd450e', 'Whole Milk',                               'Dairy & Creamers', 'gal'),
  ('9a546a88-8ed1-4369-b75d-28e1e3391126', 'Eggs',                                     'Dairy & Creamers', 'dozen'),
  ('8f5c25f7-e5ed-44ce-80c2-44d2a8e6b321', 'Cream Cheese',                             'Dairy & Creamers', 'unit'),
  ('accfdbb5-2427-4b79-9696-0d6bb443a9fa', 'Heavy Cream',                              'Dairy & Creamers', 'qt'),
  ('a4e36f8d-59ad-44af-90ab-29ffbf3828c5', 'Milk Evaporated 12oz',                     'Dairy & Creamers', 'can'),
  ('6f7d921d-b7f1-4de0-bffe-8630c405b7a6', 'Sweetened Condensed Milk 14oz',            'Dairy & Creamers', 'can'),
  ('95fd3128-d8cc-47bd-91e5-d04abd542740', 'Almond Milk',                              'Dairy & Creamers', 'carton'),
  ('7cdd5ed6-fbdd-443d-9bbd-e7db90e7c5b2', 'Oat Milk',                                 'Dairy & Creamers', 'carton'),

  -- ── Meat & Cheese ─────────────────────────────────────────
  ('971d5d0a-15dd-4258-a43e-a0d38caa97a2', 'Mozzarella',                               'Meat & Cheese', 'lb'),
  ('6e8c1cca-6236-4078-a203-96bb22b4597b', 'Cotija Cheese',                            'Meat & Cheese', 'unit'),
  ('e091d126-a476-46cc-8617-2575884974b4', 'Chicken Breast (Bulk)',                    'Meat & Cheese', 'lb'),
  ('78016b11-6ccc-4dc9-83d0-9d7b659b2c44', 'KS Hot Dogs',                              'Meat & Cheese', 'unit'),
  ('bf172aab-a338-4af5-b48f-840c66ad7ef9', 'Laughing Cow Light Wedges',                'Meat & Cheese', 'unit'),
  ('3d9f4650-cfde-4496-94c6-14344728af09', 'Kraft Grated Parmesan Cheese',             'Meat & Cheese', 'unit'),

  -- ── Fruits & Produce ──────────────────────────────────────
  ('71ec3c2a-cda9-44aa-8798-801e6b69b6b7', 'Bananas (bag)',                            'Fruits & Produce', 'bag'),
  ('76199766-9adc-4b11-9e1a-9980bf98187b', 'Strawberries',                             'Fruits & Produce', 'flat'),
  ('2a77dd45-9cd2-4da1-bb32-c6fc276a41de', 'Lemons',                                   'Fruits & Produce', 'unit'),
  ('327cdceb-9e63-4749-82f6-4d5a48dd5a3c', 'Limes',                                    'Fruits & Produce', 'unit'),
  ('23e81ab3-3fba-4d69-a02a-0b22f0621173', 'Oranges',                                  'Fruits & Produce', 'unit'),
  ('1c90515c-0557-4513-8b4c-7b70f414ae0a', 'Corn',                                     'Fruits & Produce', 'unit'),
  ('13ed168b-ff9d-410c-8773-6c67fabac1be', 'Potatoes',                                 'Fruits & Produce', 'lb'),
  ('4a7d8231-e7fe-4cb9-86d4-5f6e318cc828', 'Organic Coconut Water',                   'Fruits & Produce', 'case'),
  ('fceb7c22-6518-43dd-ae07-e593c8f7f030', 'Sliced Peaches',                           'Fruits & Produce', 'can'),
  ('371e4358-0d76-46ca-b230-c308e899a1dd', 'Seedless Watermelon',                      'Fruits & Produce', 'unit'),
  ('e157a4fa-693a-4ba6-a795-6e91841ee8ff', 'Mango Chunk IQF',                          'Fruits & Produce', 'bag'),
  ('8ebdccef-7e00-4e6c-892c-854236a3224e', 'Mango Dice IQF',                           'Fruits & Produce', 'bag'),

  -- ── Dry Ingredients ───────────────────────────────────────
  ('7dd28725-34a4-4706-9e13-3228caab87bf', 'All Purpose Flour',                        'Dry Ingredients', 'bag'),
  ('b95e2b96-1d8f-4e13-a917-bf3604f1f58e', 'KIKO Bread Crumbs (Japanese)',             'Dry Ingredients', 'bag'),
  ('776bab18-88cd-48fa-b1ee-06b11899f7ff', 'Yeast Instant Dry',                        'Dry Ingredients', 'unit'),
  ('9f1b042a-61bc-4bb9-a91d-759eefa25bdd', 'Cornstarch 3 lbs',                         'Dry Ingredients', 'unit'),
  ('a3e9635a-a6ca-4d5a-979a-fce3b9a6d0d9', 'Sugar Gran Nat 50#',                       'Dry Ingredients', 'bag'),
  ('6b98e648-d869-429f-ba58-9a5d735d7bfe', 'Kosher Salt',                              'Dry Ingredients', 'unit'),
  ('916623e5-ee28-40a5-a4c7-e7efe8b73d98', 'Tajin',                                    'Dry Ingredients', 'unit'),
  ('af913fdd-8107-4627-82fa-25d59d2fc840', 'Onion Powder 5#',                          'Dry Ingredients', 'unit'),
  ('2a7f180c-0385-4beb-9979-16fb7906cfcc', 'Pink Salt',                                'Dry Ingredients', 'unit'),
  ('b9f642f6-af75-445d-9ebb-f267dcc7a2d3', 'Organic Brown Sugar',                      'Dry Ingredients', 'bag'),

  -- ── Sauces & Condiments ───────────────────────────────────
  ('c4b0f74f-7b6d-434c-966b-e77578a742f3', 'OIL CLEAR SOY',                            'Sauces & Condiments', 'bottle'),
  ('247c6073-6639-48d4-b175-c2a1c9ae9b1a', 'Heinz Ketchup (3/44oz)',                   'Sauces & Condiments', 'case'),
  ('976e9a94-1500-44f0-8852-42e190f7e66e', 'Hellmann''s Mayo (1 gal)',                 'Sauces & Condiments', 'jug'),
  ('ef92ad07-3b3b-4363-a736-876ddb33fa4a', 'Nutella Tub 6.6#',                         'Sauces & Condiments', 'unit'),
  ('7b475c7d-b71d-4a5e-a931-1f8dd126f451', 'Honey Hot Sauce',                          'Sauces & Condiments', 'bottle'),
  ('c9f81d02-4ae5-4923-8601-05d121a4e182', 'Sriracha',                                 'Sauces & Condiments', 'bottle'),
  ('6f8dbeb8-07af-46fc-8eae-27f925c46d0c', 'Nacho Cheese Sauce',                       'Sauces & Condiments', 'can'),
  ('b042bbbe-b248-4654-b7ad-a53119f2c29e', 'Chamoy',                                   'Sauces & Condiments', 'bottle'),

  -- ── Snacks & Desserts ─────────────────────────────────────
  ('50368c2b-c8b7-4d63-9ffb-ae2c88e5954a', 'French Fry 3/8 Big C',                    'Snacks & Desserts', 'case'),
  ('2f95a97b-1a41-48cb-9c7d-1aad0244d929', 'Onion Ring',                               'Snacks & Desserts', 'bag'),
  ('283f2fa6-41a7-46f0-9d62-b406eb1a0d30', 'Jif Creamy Peanut Butter',                 'Snacks & Desserts', 'unit'),
  ('5f52f979-96ef-4f3d-8f24-4e3461501425', 'OREO (Bulk)',                               'Snacks & Desserts', 'case'),
  ('12bb3637-cfc6-44e7-b880-6df8b1cac555', 'Oreo 2.5#',                                'Snacks & Desserts', 'bag'),
  ('23fbf4e2-7549-446b-9182-e7ec509aaa9f', 'Shin Black Ramen',                         'Snacks & Desserts', 'case'),
  ('658d2a8f-b347-41a4-b0d8-f0edbd3d5988', 'Shin Ramyun Noodles',                      'Snacks & Desserts', 'case'),
  ('353647eb-d4e6-4852-931f-090b53887d72', 'Samyang Buldak Ramen Carbonara',            'Snacks & Desserts', 'case'),
  ('7a534859-d650-402d-bebb-eb286e71aaa9', 'Flaming Hot Cheeto XL bags',               'Snacks & Desserts', 'case'),

  -- ── Packaging ─────────────────────────────────────────────
  ('fcdd837c-fd37-45b4-940e-5f8c0bf95a89', 'PP Sealing Film - Good Time 450m',         'Packaging', 'roll'),
  ('42c72e7c-f7bf-42d7-b891-1f7932cee20b', 'PP Cup V660 (660ml/22oz, 1000pcs)',         'Packaging', 'case'),
  ('ead35f0c-b6c2-472b-a6b3-dfc237c688c1', 'Poly Bags',                                'Packaging', 'box'),
  ('520759f5-61a2-4463-8a50-7154ad7dec02', 'T-Shirt Bags Small',                       'Packaging', 'box'),
  ('5c5d0353-1bd6-4765-bad2-f90b3e6b6a09', 'T-Shirt Bags Medium',                      'Packaging', 'box'),
  ('f7e9babc-4983-47e3-83ff-721072e26589', 'Gallon Plus Freezer Bags',                 'Packaging', 'box'),
  ('5480dcc8-eb44-4d28-9741-117019980c22', 'Kraft Shopping Bag 8x4.5x10 - 250/Case',  'Packaging', 'case'),
  ('a4b78d0a-db59-469e-adda-c95ea3659dce', 'Sandwich/Cookie Bag 5x5x1 - 1000/Box',    'Packaging', 'box'),
  ('3e3d4248-069b-4789-9fa4-f63866761539', 'Bakery Box 8x8x2.5 Window - 200/Case',     'Packaging', 'case'),
  ('e259cb86-3161-4565-adfe-83cd2ba6ab2f', 'White Cupcake/Bakery Box 4x4x4 - 200/Case','Packaging', 'case'),
  ('37de373a-bb64-4e75-98a4-91ddedfdab26', 'Center Pull Paper Towel 500'' - 6/Case',   'Packaging', 'case'),
  ('cd211575-d933-4d6d-b6fe-cc96c6e1d0b0', 'Jumbo TP Roll 720'' - 12/Case',            'Packaging', 'case'),
  ('fa3fbde3-fe45-4c34-b594-441f350d0608', 'Drink Carrier 4-Cup 200/Case',             'Packaging', 'case'),
  ('c3d87142-fceb-4fab-9366-681e5053ff16', 'Clear PET Cold Cup 24oz - 600/Case',       'Packaging', 'case'),
  ('da671575-6e05-4f67-b130-be39b9777ade', 'Clear Strawless Sip Lid - 1000/Case',      'Packaging', 'case'),
  ('2537e6ea-d317-47be-9928-6e1f01213acd', 'PET Dome Lid w/ 2" Hole - 1000/Case',      'Packaging', 'case'),
  ('60d0615b-3347-4b43-bf63-2d34dcebbfc1', 'PET Lid for Souffle Cup - 2500/Case',      'Packaging', 'case'),
  ('d7022a66-89b6-49bf-8e78-80fe3d4a07ef', 'Black Souffle Cup 2oz - 2500/Case',        'Packaging', 'case'),
  ('aa6620a4-ba9e-4806-ac27-8e32db255165', 'Paper Food Tray 1000/Case',                'Packaging', 'case'),
  ('714ee7ed-26fa-48d8-b878-6102bd550753', 'Kraft Basket Liner / Deli Wrap - 5000/Case','Packaging','case'),
  ('94627bd5-63af-4279-a3c8-4497f5ac867c', 'Kraft Take-Out Container 300/Case',        'Packaging', 'case'),
  ('5bf4d432-558a-4add-b53e-c3bd129c95a7', 'Hot Dog Clamshell Container 500/Case',     'Packaging', 'case'),
  ('619319c1-ea7a-4847-a2f3-70f341850fc4', 'Interfold Paper Napkin - 6000/Case',       'Packaging', 'case'),
  ('3b582a04-6ff9-4750-a76f-146875f62f90', 'Boba Straws 1600ct (0.39x9")',             'Packaging', 'case'),
  ('12c5f311-4c7c-4c6c-b257-c9f670638320', 'Plastic Dome Cup Lids 1000ct (90mm)',      'Packaging', 'case'),
  ('bb161da9-ad2e-412b-b1a1-f284109fa45f', 'Tamper-Evident Drink Carrier - 1000/Case', 'Packaging', 'case'),

  -- ── Cleaning Supplies ─────────────────────────────────────
  ('84256e6f-600d-4da0-8633-3faad07914e8', 'Gloves (LG / MD)',                         'Cleaning Supplies', 'box'),
  ('6eebac91-8abd-4449-b5e1-04c88977da19', 'Degreaser 1 Gal',                          'Cleaning Supplies', 'jug'),
  ('6f7b771e-7000-4840-a276-33037ca407ff', 'Dish Soap',                                'Cleaning Supplies', 'bottle'),
  ('35a288ba-946c-4111-9432-d205c09d6564', 'Scrub Daddy',                              'Cleaning Supplies', 'unit'),
  ('905d0532-1f2e-4340-a398-cedf2b55f427', '33-Gallon Trash Bag',                      'Cleaning Supplies', 'box'),
  ('2124b5d4-aa2c-4220-960e-53fe5a5a8cf8', '13-Gallon Kitchen Trash Bag',              'Cleaning Supplies', 'box'),
  ('225e2019-3ca3-4a16-8689-960d9b707938', 'Lysol Disinfecting Wipes',                 'Cleaning Supplies', 'unit'),
  ('1ae6ab53-2827-4ca6-8941-e3061b641288', 'Hand Soap',                                'Cleaning Supplies', 'bottle'),

  -- ── Drinks ────────────────────────────────────────────────
  ('0b6f3891-e09a-4e3c-aa59-6996a197de38', 'Drinking Water',                           'Drinks', 'case'),
  ('243ff760-061b-4b57-807e-777e39f3a6e4', 'Coke',                                     'Drinks', 'case'),
  ('95659c9c-5958-4c6c-bf14-190b657503bf', 'Diet Coke',                                'Drinks', 'case'),
  ('9b983c88-95b9-4796-a54e-81fea6ed6e7b', 'Sprite',                                   'Drinks', 'case'),
  ('7448657e-4e17-4024-bafe-3d56ff19f99a', 'Sugar Free Dr Pepper',                     'Drinks', 'case')

) AS item(id, name, cat_name, unit)
JOIN inventory_categories cat ON cat.name = item.cat_name;
