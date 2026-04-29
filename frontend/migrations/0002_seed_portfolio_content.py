from django.db import migrations


def seed_portfolio_content(apps, schema_editor):
    NavigationItem = apps.get_model("frontend", "NavigationItem")
    Project = apps.get_model("frontend", "Project")
    ProjectImage = apps.get_model("frontend", "ProjectImage")
    SiteSettings = apps.get_model("frontend", "SiteSettings")
    Skill = apps.get_model("frontend", "Skill")
    SocialLink = apps.get_model("frontend", "SocialLink")

    SiteSettings.objects.update_or_create(
        pk=1,
        defaults={
            "site_title": "Mohsin - Portfolio",
            "brand_name": "Muhammad Mohsin",
            "hero_name": "Muhammad Mohsin",
            "hero_subtitle": "Graphic Designer - Problem Solver - Builder",
            "hero_bio": (
                "I craft modern, high-impact visuals and modern digital experiences. "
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

    if not NavigationItem.objects.exists():
        NavigationItem.objects.bulk_create(
            [
                NavigationItem(
                    label="Profile",
                    target="#profile",
                    icon_class="ti ti-user",
                    location="header",
                    sort_order=1,
                ),
                NavigationItem(
                    label="Skills",
                    target="#skills",
                    icon_class="ti ti-chart-bar",
                    location="header",
                    sort_order=2,
                ),
                NavigationItem(
                    label="Projects",
                    target="#projects",
                    icon_class="ti ti-layout-grid",
                    location="header",
                    sort_order=3,
                ),
                NavigationItem(
                    label="AI Tool",
                    target="#ai-tool",
                    icon_class="ti ti-sparkles",
                    location="header",
                    sort_order=4,
                ),
                NavigationItem(
                    label="Contact",
                    target="#contact",
                    icon_class="ti ti-mail",
                    location="footer",
                    sort_order=1,
                ),
                NavigationItem(
                    label="Back To Top",
                    target="#top",
                    icon_class="ti ti-arrow-up",
                    location="footer",
                    sort_order=2,
                ),
            ]
        )

    if not SocialLink.objects.exists():
        SocialLink.objects.bulk_create(
            [
                SocialLink(
                    label="LinkedIn",
                    url="https://www.linkedin.com/in/muhammad-mohsin-a91a04342",
                    icon_class="ti ti-brand-linkedin",
                    sort_order=1,
                ),
                SocialLink(
                    label="Behance",
                    url="https://www.behance.net/lashergaming",
                    icon_class="ti ti-brand-behance",
                    sort_order=2,
                ),
                SocialLink(
                    label="Email",
                    url="mailto:mohsinlasher@gmail.com",
                    icon_class="ti ti-mail",
                    sort_order=3,
                ),
                SocialLink(
                    label="WhatsApp",
                    url="https://wa.me/message/ZGTN5NCB6G6TB1",
                    icon_class="ti ti-brand-whatsapp",
                    sort_order=4,
                ),
            ]
        )

    if not Skill.objects.exists():
        Skill.objects.bulk_create(
            [
                Skill(category="skills", name="Social Media / Photo Manipulation", percent=90, sort_order=1),
                Skill(category="skills", name="HTML & CSS", percent=95, sort_order=2),
                Skill(category="skills", name="Python", percent=80, sort_order=3),
                Skill(category="technologies", name="React / Next.js", percent=85, sort_order=1),
                Skill(category="technologies", name="Node.js / Express", percent=80, sort_order=2),
                Skill(category="technologies", name="Databases (SQL / NoSQL)", percent=75, sort_order=3),
            ]
        )

    projects_seed = [
        {
            "title": "Social Media Designs",
            "slug": "social-media-designs",
            "description": "Campaign-driven post designs focused on bold presentation, product hierarchy, and stronger visual storytelling.",
            "tags": "Posts, Banners, Social Media",
            "cover_image_url": "/static/assets/PRODUCT.png",
            "sort_order": 1,
            "images": [
                ("/static/assets/PRODUCT.png", "Social media designs showcase", "Featured product campaign visual."),
                ("/static/assets/sony post design.png", "Sony campaign design", "Sony campaign post with sharper composition."),
                ("/static/assets/sony2 post design.png", "Sony campaign variation", "Alternate Sony creative with stronger visual hierarchy."),
                ("/static/assets/sony3 post design.png", "Sony campaign poster", "Poster-style social layout with bold contrast."),
                ("/static/assets/samsung.png", "Samsung promo design", "Premium promo-focused social asset for Samsung."),
                ("/static/assets/samsung4.png", "Samsung layout design", "Refined branded layout for product storytelling."),
            ],
        },
        {
            "title": "API Performance Monitor",
            "slug": "api-performance-monitor",
            "description": "A polished monitoring concept for showing system health, response flow, and analytics in a more productized way.",
            "tags": "Node.js, Express, Chart.js",
            "cover_image_url": "/static/assets/PRODUCT2.png",
            "sort_order": 2,
            "images": [
                ("/static/assets/PRODUCT2.png", "API monitor cover", "Performance dashboard concept cover."),
                ("/static/assets/Untitled-2.png", "API dashboard concept", "Expanded dashboard view for service status."),
                ("/static/assets/Untitled-3.png", "API analytics concept", "Analytics frame for trends and service visibility."),
                ("/static/assets/Untitled-4.png", "API metrics layout", "Metrics-focused layout for a polished case study feel."),
            ],
        },
        {
            "title": "Personal Knowledge Base",
            "slug": "personal-knowledge-base",
            "description": "A clean visual system for browsing notes, references, and longer-form content with better readability.",
            "tags": "Next.js, Markdown, Prisma",
            "cover_image_url": "/static/assets/PRODUCT.png",
            "sort_order": 3,
            "images": [
                ("/static/assets/PRODUCT.png", "Knowledge base showcase", "Focused case-study cover image."),
                ("/static/assets/ok.png", "Knowledge base workspace", "Workspace exploration for content organization."),
                ("/static/assets/oks.png", "Knowledge base compact layout", "Compact layout designed for easier scanning."),
                ("/static/assets/newsss.png", "Knowledge base editorial layout", "Editorial-style panel for structured reading."),
            ],
        },
    ]

    for project_data in projects_seed:
        project, _ = Project.objects.update_or_create(
            slug=project_data["slug"],
            defaults={
                "title": project_data["title"],
                "description": project_data["description"],
                "tags": project_data["tags"],
                "cover_image_url": project_data["cover_image_url"],
                "published": True,
                "sort_order": project_data["sort_order"],
            },
        )

        if not ProjectImage.objects.filter(project=project).exists():
            ProjectImage.objects.bulk_create(
                [
                    ProjectImage(
                        project=project,
                        image_url=image_url,
                        alt_text=alt_text,
                        caption=caption,
                        sort_order=index,
                    )
                    for index, (image_url, alt_text, caption) in enumerate(project_data["images"])
                ]
            )


class Migration(migrations.Migration):
    dependencies = [
        ("frontend", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_portfolio_content, migrations.RunPython.noop),
    ]
