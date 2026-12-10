
# AutoCompare 

### Compare Vehicles. Make Smarter Decisions.

AutoCompare is a responsive vehicle comparison web application built using React, Vite, and Supabase. It helps users compare vehicles based on their specifications, variants, pricing, and estimated on-road costs across different cities.

The platform provides a simple and interactive interface to explore vehicle information and make informed comparisons.

---

## ✨ Key Features

- **Vehicle Comparison:** Compare two vehicles side by side using a structured comparison table.
- **Multiple Vehicle Categories:** Explore and compare vehicles across supported categories.
- **Variant Selection:** Select different variants to compare their specifications and pricing.
- **Specification Scoring:** Evaluate vehicles using a specification-based scoring system.
- **City-Based On-Road Estimates:** View estimated on-road costs using city-specific tax rates.
- **Responsive Interface:** Access the application across different screen sizes.
- **Theme Switching:** Automatically follows the operating system's theme preference, with an option to switch between light and dark modes.
- **Fallback Catalog:** Displays bundled sample vehicle data when Supabase is unavailable or its schema has not been configured.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Building the user interface |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| HTML5 | Page structure |
| CSS3 | Styling and responsive design |
| Supabase | Database and vehicle catalog |
| PostgreSQL | Relational database |
| Git & GitHub | Version control and collaboration |

---

## 🗄️ Database Architecture

AutoCompare uses Supabase to store and retrieve vehicle information.

The database includes four main tables:

| Table | Purpose |
|---|---|
| `vehicles` | Stores vehicle details and specifications |
| `brands` | Stores manufacturer information and logos |
| `variants` | Stores vehicle variant information |
| `city_tax_rates` | Stores city-specific tax rates |

### Database Features

- Supabase PostgreSQL integration.
- Read-only Row Level Security (RLS) policies.
- Public browser access restricted to `SELECT` operations.
- Sample vehicle, variant, and city-rate records.
- Related vehicle and brand information.

The frontend retrieves vehicle records along with their associated brand and variant information.

---

## 🚀 Getting Started

Follow these instructions to run AutoCompare locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- A Supabase project

### 1. Clone the Repository

```bash
git clone https://github.com/DoddiNavadeepReddy/WAD.git
```

### 2. Navigate to the Project Directory

```bash
cd WAD
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Copy `.env.example` and create a `.env` file in the project root.

Add your Supabase project credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_public_anon_key
```

**Important:** Never expose your Supabase service-role key in frontend code or Vite environment variables.

### 5. Configure the Supabase Database

1. Open your Supabase project.
2. Navigate to the SQL Editor.
3. Open `supabase_schema.sql` from the repository.
4. Copy its contents into the SQL Editor.
5. Execute the SQL script to create the required tables, policies, permissions, and sample data.

### 6. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

---

## 🏗️ Project Architecture

The application follows a React component-based architecture.

- **Frontend:** React components manage the user interface and comparison experience.
- **Styling:** CSS provides responsive layouts and theme support.
- **Database:** Supabase manages vehicle information, brands, variants, and city tax rates.
- **Data Handling:** The application retrieves database records and provides bundled sample data as a fallback.

---

## 🖼️ Vehicle Images and Credits

Vehicle photographs are bundled locally under:

```text
public/images/
```

These images are used in the sample catalog and supported Supabase vehicle records.

Image credits and reuse licenses are documented in:

[`public/image-credits.html`](./public/image-credits.html)

The Yamaha R15 image is identified by model family only; its exact generation is not specified in the image source.

---

## ⚠️ Important Notes

- Vehicle specifications and sample prices are illustrative and should not be treated as official purchase quotations.
- On-road estimates may vary depending on location, insurance, dealer charges, and applicable taxes.
- Verify vehicle specifications and pricing with the manufacturer or authorized dealer before making a purchase decision.
- If Supabase is unavailable or the database schema has not been configured, the application uses its bundled sample catalog.
- The Toyota Land Cruiser 300 is included as a local preview when it is missing from an existing database. Applying the updated SQL schema adds the corresponding sample data.

---

## 📦 Production Build

To generate an optimized production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

---

## 🔮 Future Enhancements

- Expand the vehicle database.
- Introduce advanced vehicle filtering and sorting.
- Add more detailed ownership and maintenance cost comparisons.
- Improve vehicle recommendation capabilities.
- Integrate regularly updated vehicle specifications and pricing.

---

## 👥 Contributors

Developed as a collaborative Web Application Development project.

**GitHub Repository:**  
[AutoCompare – WAD](https://github.com/DoddiNavadeepReddy/WAD)

---

<p align="center">
  <strong>AutoCompare</strong><br>
  Compare Better. Choose Smarter.
</p>
