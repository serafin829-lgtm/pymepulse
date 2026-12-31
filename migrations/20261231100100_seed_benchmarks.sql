-- Illustrative default values for each SMB vertical. Visitors can adjust them in the simulator.
INSERT INTO industry_benchmarks (
  vertical, label_en, label_es, avg_monthly_visitors, avg_ticket_eur, baseline_conversion_rate, top_quartile_score
) VALUES
  ('home_services', 'Home Services & Renovations', 'Reformas y Servicios del Hogar', 1400, 1850.00, 0.0240, 84),
  ('clinic', 'Dental & Medical Clinics', 'Clínicas Dentales y Salud', 2200, 320.00, 0.0380, 87),
  ('hospitality', 'Restaurants & Hospitality', 'Restauración y Hostelería', 3500, 68.00, 0.0520, 82),
  ('local_retail', 'Local Retail & Showrooms', 'Comercio Local y Tiendas', 1900, 115.00, 0.0290, 81),
  ('b2b_services', 'B2B Agencies & Consultancies', 'Agencias y Servicios B2B', 950, 2400.00, 0.0190, 88)
ON CONFLICT (vertical) DO NOTHING;
