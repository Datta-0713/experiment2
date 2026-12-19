# FORM & FIELD

FORM & FIELD is a self-initiated website project for a fictional creative production studio. I liked the visual direction of LxL Creative and used it as a design reference while building a separate website with its own name, content, pages and interactions. The studio, team, brands and project stories shown here are fictional concept material, not paid client work.

## What I built

A complete multi-page studio website with a work archive, individual project pages, services, studio information, an about page and a working contact form. I also built a private CMS so the site's content, projects, services, contact details and media can be updated without editing the website code.

## Tech stack

- **Website:** Vite, HTML, CSS and vanilla JavaScript.
- **Page transitions:** Barba.js.
- **Animation:** GSAP and ScrollTrigger.
- **Smooth scrolling:** Lenis.
- **CMS and data:** A custom JavaScript CMS backed by Supabase (PostgreSQL, Auth and Storage).
- **Hosting:** Vercel.
- **Email notifications:** Resend.

## How the CMS works

I built the CMS around the content this website actually needs. From the admin area, I can update page text, projects, services, images, videos, contact details and social links. The content is stored in Supabase. When I publish, Vercel rebuilds the public pages with the latest content and deploys the updated website. Images and videos are stored separately from the text, so I can replace them from the media library.

## Security decisions

The CMS is private and does not offer public account creation. Only an authorised admin can edit content, upload media or view enquiries. Private keys stay on the server, database access is restricted, and contact-form submissions are checked before they are saved. Enquiries are stored so they can still be reviewed if an email notification cannot be sent.

## Hosting and storage

The public website and CMS are hosted on Vercel. Supabase stores the website content, admin accounts and media files. Resend handles enquiry notifications when a verified sender and recipient have been configured.

## Assets

The photographs, video clips and typefaces used in the project are credited in [ASSET-CREDITS.md](ASSET-CREDITS.md), with their creators and source links where available.
