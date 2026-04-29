"""
Management command: populate_sample_data

Populates the database with sample portfolio content so the home page
renders correctly on a fresh deployment.  Every operation uses
get_or_create / update_or_create so the command is fully idempotent —
safe to run multiple times without duplicating records.

Usage:
    python manage.py populate_sample_data
"""

from django.core.management.base import BaseCommand

from frontend.models import NavigationItem, Project, ProjectImage, SiteSettings, Skill, SocialLink


class Command(BaseCommand):
    help = "Populate the database with sample portfolio data (idempotent)."

    def handle(self, *args, **options):
        self._populate_site_settings()
        self._populate_navigation()
        self._populate_social_links()
        self._populate_skills()
        self._populate_projects()
        self.stdout.write(self.style.SUCCESS("Sample data population complete."))

    # ------------------------------------------------------------------
    # SiteSettings
    # ------------------------------------------------------------------

    def _populate_site_settings(self):
        obj, created = SiteSettings.objects.update_or_create(
            pk=1,
            defaults={
                "site_title": "Mohsin - Portfolio",
                "brand_name": "Muhammad Mohsin",
                "hero_name": "Muhammad Mohsin",
                "hero_subtitle": "Graphic Designer - Problem Solver - Builder",
                "hero_bio": (
                    "I craft modern, high-impact visuals and digital experiences. "
                    "From social campaigns to polished portfolio work, I enjoy turning "
                    "ideas into clean, memorable design."
                ),
                "profile_image_url": "/static/assets/mohsin.png",
                "primary_cta_label": "View My Work",
                "primary_cta_target": "#projects",
                "secondary_cta_label": "Contact Me",
                "secondary_cta_target": "#contact",
                "skills_heading": "Skills & Technologies",
                "skills_intro": (
                    "A focused toolkit for brand systems, social content, and visual storytelling."
                ),
                "projects_heading": "Selected Projects",
                "projects_intro": "Curated work that reflects how I think and build.",
                "ai_heading": "AI-Powered Graphic Design Idea Tool",
                "ai_intro": (
                    "Share a few creative details and this tool will generate a polished "
                    "design concept for posts, campaigns, and brand visuals."
                ),
                "ai_placeholder": (
                    "Fill in the form and let the AI helper craft a creative direction "
                    "for your next graphic design concept."
                ),
                "contact_heading": "Let's Build Something",
                "contact_intro": (
                    "Open to interesting problems, thoughtful teams, and impactful work."
                ),
                "primary_contact_label": "Email Me",
                "primary_contact_url": "mailto:mohsinlasher@gmail.com",
                "primary_contact_icon": "ti ti-mail",
                "secondary_contact_label": "View Behance",
                "secondary_contact_url": "https://www.behance.net/lashergaming",
                "secondary_contact_icon": "ti ti-brand-behance",
            },
        )
        verb = "Created" if created else "Updated"
        self.stdout.write(f"  {verb} SiteSettings (pk=1)")

    # ------------------------------------------------------------------
    # Navigation
    # ------------------------------------------------------------------

    def _populate_navigation(self):
        nav_items = [
            # Header
            dict(label="Profile",  target="#profile",  icon_class="ti ti-user",        location="header", sort_order=1),
            dict(label="Skills",   target="#skills",   icon_class="ti ti-chart-bar",   location="header", sort_order=2),
            dict(label="Projects", target="#projects", icon_class="ti ti-layout-grid", location="header", sort_order=3),
            dict(label="AI Tool",  target="#ai-tool",  icon_class="ti ti-sparkles",    location="header", sort_order=4),
            # Footer
            dict(label="Contact",     target="#contact", icon_class="ti ti-mail",      location="footer", sort_order=1),
            dict(label="Back To Top", target="#top",     icon_class="ti ti-arrow-up",  location="footer", sort_order=2),
        ]

        for item in nav_items:
            obj, created = NavigationItem.objects.get_or_create(
                label=item["label"],
                location=item["location"],
                defaults={
                    "target": item["target"],
                    "icon_class": item["icon_class"],
                    "sort_order": item["sort_order"],
                    "is_active": True,
                },
            )
            verb = "Created" if created else "Exists"
            self.stdout.write(f"  {verb}  NavigationItem: [{item['location']}] {item['label']}")

    # ------------------------------------------------------------------
    # Social links
    # ------------------------------------------------------------------

    def _populate_social_links(self):
        social_links = [
            dict(label="LinkedIn",  url="https://www.linkedin.com/in/muhammad-mohsin-a91a04342", icon_class="ti ti-brand-linkedin",  sort_order=1),
            dict(label="Behance",   url="https://www.behance.net/lashergaming",                  icon_class="ti ti-brand-behance",   sort_order=2),
            dict(label="GitHub",    url="https://github.com/",                                   icon_class="ti ti-brand-github",    sort_order=3),
            dict(label="Twitter",   url="https://twitter.com/",                                  icon_class="ti ti-brand-twitter",   sort_order=4),
            dict(label="Email",     url="mailto:mohsinlasher@gmail.com",                         icon_class="ti ti-mail",            sort_order=5),
            dict(label="WhatsApp",  url="https://wa.me/message/ZGTN5NCB6G6TB1",                 icon_class="ti ti-brand-whatsapp",  sort_order=6),
        ]

        for link in social_links:
            obj, created = SocialLink.objects.get_or_create(
                label=link["label"],
                defaults={
                    "url": link["url"],
                    "icon_class": link["icon_class"],
                    "sort_order": link["sort_order"],
                    "is_active": True,
                },
            )
            verb = "Created" if created else "Exists"
            self.stdout.write(f"  {verb}  SocialLink: {link['label']}")

    # ------------------------------------------------------------------
    # Skills & Technologies
    # ------------------------------------------------------------------

    def _populate_skills(self):
        skills = [
            # Skills category
            dict(category="skills", name="Social Media / Photo Manipulation", percent=90, sort_order=1),
            dict(category="skills", name="Frontend Development (HTML & CSS)",  percent=95, sort_order=2),
            dict(category="skills", name="Backend Development (Python)",        percent=80, sort_order=3),
            # Technologies category
            dict(category="technologies", name="React / Next.js",          percent=85, sort_order=1),
            dict(category="technologies", name="Node.js / Express",        percent=80, sort_order=2),
            dict(category="technologies", name="Databases (SQL / NoSQL)",  percent=75, sort_order=3),
            dict(category="technologies", name="DevOps / Docker / CI-CD",  percent=70, sort_order=4),
        ]

        for skill in skills:
            obj, created = Skill.objects.get_or_create(
                category=skill["category"],
                name=skill["name"],
                defaults={
                    "percent": skill["percent"],
                    "sort_order": skill["sort_order"],
                    "is_active": True,
                },
            )
            verb = "Created" if created else "Exists"
            self.stdout.write(f"  {verb}  Skill [{skill['category']}]: {skill['name']}")

    # ------------------------------------------------------------------
    # Projects
    # ------------------------------------------------------------------

    def _populate_projects(self):
        projects_data = [
            {
                "title": "Social Media Designs",
                "slug": "social-media-designs",
                "description": (
                    "Campaign-driven post designs focused on bold presentation, "
                    "product hierarchy, and stronger visual storytelling."
                ),
                "tags": "Posts, Banners, Social Media",
                "cover_image_url": "/static/assets/PRODUCT.png",
                "sort_order": 1,
                "images": [
                    ("/static/assets/PRODUCT.png",          "Social media designs showcase",    "Featured product campaign visual."),
                    ("/static/assets/sony post design.png", "Sony campaign design",             "Sony campaign post with sharper composition."),
                    ("/static/assets/sony2 post design.png","Sony campaign variation",          "Alternate Sony creative with stronger visual hierarchy."),
                    ("/static/assets/sony3 post design.png","Sony campaign poster",             "Poster-style social layout with bold contrast."),
                    ("/static/assets/samsung.png",          "Samsung promo design",             "Premium promo-focused social asset for Samsung."),
                    ("/static/assets/samsung4.png",         "Samsung layout design",            "Refined branded layout for product storytelling."),
                ],
            },
            {
                "title": "API Performance Monitor",
                "slug": "api-performance-monitor",
                "description": (
                    "A polished monitoring concept for showing system health, "
                    "response flow, and analytics in a more productized way."
                ),
                "tags": "Node.js, Express, Chart.js",
                "cover_image_url": "/static/assets/PRODUCT2.png",
                "sort_order": 2,
                "images": [
                    ("/static/assets/PRODUCT2.png",   "API monitor cover",      "Performance dashboard concept cover."),
                    ("/static/assets/Untitled-2.png", "API dashboard concept",  "Expanded dashboard view for service status."),
                    ("/static/assets/Untitled-3.png", "API analytics concept",  "Analytics frame for trends and service visibility."),
                    ("/static/assets/Untitled-4.png", "API metrics layout",     "Metrics-focused layout for a polished case study feel."),
                ],
            },
            {
                "title": "Personal Knowledge Base",
                "slug": "personal-knowledge-base",
                "description": (
                    "A clean visual system for browsing notes, references, and "
                    "longer-form content with better readability."
                ),
                "tags": "Next.js, Markdown, Prisma",
                "cover_image_url": "/static/assets/PRODUCT.png",
                "sort_order": 3,
                "images": [
                    ("/static/assets/PRODUCT.png",  "Knowledge base showcase",        "Focused case-study cover image."),
                    ("/static/assets/ok.png",       "Knowledge base workspace",       "Workspace exploration for content organization."),
                    ("/static/assets/oks.png",      "Knowledge base compact layout",  "Compact layout designed for easier scanning."),
                    ("/static/assets/newsss.png",   "Knowledge base editorial layout","Editorial-style panel for structured reading."),
                ],
            },
        ]

        for data in projects_data:
            project, created = Project.objects.update_or_create(
                slug=data["slug"],
                defaults={
                    "title": data["title"],
                    "description": data["description"],
                    "tags": data["tags"],
                    "cover_image_url": data["cover_image_url"],
                    "published": True,
                    "sort_order": data["sort_order"],
                },
            )
            verb = "Created" if created else "Updated"
            self.stdout.write(f"  {verb}  Project: {data['title']}")

            # Only add gallery images when the project is brand-new (avoid
            # duplicating images on subsequent runs while still allowing the
            # project metadata above to be updated).
            if created or not ProjectImage.objects.filter(project=project).exists():
                ProjectImage.objects.filter(project=project).delete()
                ProjectImage.objects.bulk_create(
                    [
                        ProjectImage(
                            project=project,
                            image_url=image_url,
                            alt_text=alt_text,
                            caption=caption,
                            sort_order=idx,
                        )
                        for idx, (image_url, alt_text, caption) in enumerate(data["images"])
                    ]
                )
                self.stdout.write(f"    → Added {len(data['images'])} gallery image(s)")
