-- Initial Schema for Multi-Tenant Medical Prescription App

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. ENUMS
create type user_role as enum ('SUPER_ADMIN', 'CLINIC_ADMIN', 'STAFF');

-- 3. TABLES

-- Clinics Table
create table public.clinics (
    id uuid primary key default uuid_generate_v4(),
    name text not null,
    slug text unique not null,
    is_active boolean default true,
    
    -- Printer settings
    print_offset_x decimal default 0,
    print_offset_y decimal default 0,
    print_scale decimal default 100,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Profiles Table (Users)
create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    clinic_id uuid references public.clinics(id) on delete restrict,
    full_name text not null,
    role user_role default 'STAFF'::user_role not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    
    -- A user must belong to a clinic unless they are SUPER_ADMIN (optional, but good practice)
    constraint clinic_required_for_non_super_admins check (
        (role = 'SUPER_ADMIN') or (clinic_id is not null)
    )
);

-- Prescription Templates Table
create table public.prescription_templates (
    id uuid primary key default uuid_generate_v4(),
    clinic_id uuid references public.clinics(id) on delete cascade not null,
    name text not null,
    template_image_url text,
    paper_width_mm decimal default 148,
    paper_height_mm decimal default 210,
    configuration jsonb default '{}'::jsonb, -- X, Y, width, fontSize for fields
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (clinic_id) -- Only one template per clinic for MVP
);

-- Prescriptions Table
create table public.prescriptions (
    id uuid primary key default uuid_generate_v4(),
    clinic_id uuid references public.clinics(id) on delete cascade not null,
    patient_name text not null,
    patient_age text,
    prescription_date date not null default current_date,
    notes text,
    created_by uuid references public.profiles(id) on delete set null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Prescription Items Table (Medications)
create table public.prescription_items (
    id uuid primary key default uuid_generate_v4(),
    prescription_id uuid references public.prescriptions(id) on delete cascade not null,
    clinic_id uuid references public.clinics(id) on delete cascade not null,
    medicine_name text not null,
    dosage text,
    instructions text,
    sort_order integer default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Clinic Medicines Table (Autocomplete)
create table public.medicines (
    id uuid primary key default uuid_generate_v4(),
    clinic_id uuid references public.clinics(id) on delete cascade not null,
    name text not null,
    default_dosage text,
    default_instructions text,
    usage_count integer default 1,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (clinic_id, name)
);

-- 4. ROW LEVEL SECURITY (RLS)
alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.prescription_templates enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.medicines enable row level security;

-- Function to get current user role
create or replace function public.get_user_role()
returns user_role as $$
  select role from public.profiles where id = auth.uid();
$$ language sql security definer;

-- Function to get current user clinic_id
create or replace function public.get_user_clinic_id()
returns uuid as $$
  select clinic_id from public.profiles where id = auth.uid();
$$ language sql security definer;

-- RLS POLICIES

-- Profiles
create policy "Users can view profiles in their own clinic"
on public.profiles for select
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can update their own profile"
on public.profiles for update
using ( id = auth.uid() );

-- Clinics
create policy "Users can view their own clinic"
on public.clinics for select
using ( id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

-- Prescription Templates
create policy "Users can view their clinic template"
on public.prescription_templates for select
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

-- Prescriptions
create policy "Users can view prescriptions in their clinic"
on public.prescriptions for select
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can create prescriptions in their clinic"
on public.prescriptions for insert
with check ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can update prescriptions in their clinic"
on public.prescriptions for update
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

-- Prescription Items
create policy "Users can view items in their clinic"
on public.prescription_items for select
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can insert items in their clinic"
on public.prescription_items for insert
with check ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can update items in their clinic"
on public.prescription_items for update
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can delete items in their clinic"
on public.prescription_items for delete
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

-- Medicines
create policy "Users can view medicines in their clinic"
on public.medicines for select
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can insert medicines in their clinic"
on public.medicines for insert
with check ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );

create policy "Users can update medicines in their clinic"
on public.medicines for update
using ( clinic_id = public.get_user_clinic_id() or public.get_user_role() = 'SUPER_ADMIN' );


-- 5. STORAGE BUCKET FOR TEMPLATES
insert into storage.buckets (id, name, public) 
values ('templates', 'templates', true)
on conflict do nothing;

create policy "Template images are publicly accessible"
on storage.objects for select
using ( bucket_id = 'templates' );

create policy "Authenticated users can upload templates"
on storage.objects for insert
with check ( bucket_id = 'templates' and auth.role() = 'authenticated' );

-- 6. TRIGGER TO CREATE PROFILE ON USER SIGNUP (Optional, depends on how users are created)
-- Usually better handled in the app for SUPER_ADMIN inviting users, but here is a simple stub:
-- (We will rely on SUPER_ADMIN creating users via the admin dashboard, or API)
