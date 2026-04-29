from django.conf import settings
from django.db import models
from django.utils.text import slugify


def resolve_stored_asset_url(value):
    raw_value = str(value or "").strip()
    if not raw_value:
        return ""

    normalized = raw_value.replace("\\", "/")
    if normalized.startswith(("http://", "https://", "/")):
        return normalized

    if normalized.startswith("./"):
        normalized = normalized[2:]

    if normalized.startswith("static/"):
        return f"{settings.STATIC_URL}{normalized.removeprefix('static/')}"

    if normalized.startswith("assets/"):
        return f"{settings.STATIC_URL}{normalized}"

    if normalized.startswith("media/"):
        return f"{settings.MEDIA_URL}{normalized.removeprefix('media/')}"

    if normalized.startswith(("projects/", "site/")):
        return f"{settings.MEDIA_URL}{normalized}"

    return normalized


class SiteSettings(models.Model):
    site_title = models.CharField(max_length=120, default="Mohsin - Portfolio")
    brand_name = models.CharField(max_length=120, default="Muhammad Mohsin")
    hero_name = models.CharField(max_length=120, default="Muhammad Mohsin")
    hero_subtitle = models.CharField(
        max_length=160, default="Graphic Designer - Problem Solver - Builder"
    )
    hero_bio = models.TextField(
        default=(
            "I craft modern, performant web experiences backed by solid engineering. "
            "From idea to deployment, I love turning complex problems into elegant, "
            "human-friendly solutions."
        )
    )
    profile_image = models.FileField(upload_to="site/profile/", blank=True)
    profile_image_url = models.CharField(
        max_length=500,
        blank=True,
        help_text="Optional external image URL ya /static/... path.",
    )
    primary_cta_label = models.CharField(max_length=80, default="View My Work")
    primary_cta_target = models.CharField(max_length=200, default="#projects")
    secondary_cta_label = models.CharField(max_length=80, default="Contact Me")
    secondary_cta_target = models.CharField(max_length=200, default="#contact")
    skills_heading = models.CharField(max_length=120, default="Skills & Technologies")
    skills_intro = models.TextField(
        default="A focused toolkit for brand systems, social content, and visual storytelling."
    )
    projects_heading = models.CharField(max_length=120, default="Selected Projects")
    projects_intro = models.TextField(
        default="Curated work that reflects how I think and build."
    )
    ai_heading = models.CharField(
        max_length=160, default="AI-Powered Graphic Design Idea Tool"
    )
    ai_intro = models.TextField(
        default=(
            "Share a few creative details and this tool will generate a polished "
            "design concept for posts, campaigns, and brand visuals."
        )
    )
    ai_placeholder = models.TextField(
        default=(
            "Fill in the form and let the AI helper craft a creative direction "
            "for your next graphic design concept."
        )
    )
    contact_heading = models.CharField(max_length=120, default="Let's Build Something")
    contact_intro = models.TextField(
        default="Open to interesting problems, thoughtful teams, and impactful work."
    )
    primary_contact_label = models.CharField(max_length=80, default="Email Me")
    primary_contact_url = models.CharField(
        max_length=200, default="mailto:mohsinlasher@gmail.com"
    )
    primary_contact_icon = models.CharField(max_length=80, default="ti ti-mail")
    secondary_contact_label = models.CharField(max_length=80, default="View Behance")
    secondary_contact_url = models.CharField(
        max_length=200, default="https://www.behance.net/lashergaming"
    )
    secondary_contact_icon = models.CharField(
        max_length=80, default="ti ti-brand-behance"
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Site Settings"
        verbose_name_plural = "Site Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @property
    def profile_image_src(self):
        if self.profile_image:
            return self.profile_image.url
        return resolve_stored_asset_url(self.profile_image_url)

    def __str__(self):
        return "Site Settings"


class NavigationItem(models.Model):
    LOCATION_HEADER = "header"
    LOCATION_FOOTER = "footer"
    LOCATION_CHOICES = [
        (LOCATION_HEADER, "Header Navigation"),
        (LOCATION_FOOTER, "Footer Navigation"),
    ]

    label = models.CharField(max_length=80)
    target = models.CharField(
        max_length=200, help_text="Example: #profile ya https://example.com"
    )
    icon_class = models.CharField(
        max_length=80,
        blank=True,
        help_text="Example: ti ti-user, ti ti-mail, ti ti-arrow-up",
    )
    location = models.CharField(
        max_length=20, choices=LOCATION_CHOICES, default=LOCATION_HEADER
    )
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["location", "sort_order", "id"]

    def __str__(self):
        return f"{self.get_location_display()}: {self.label}"


class SocialLink(models.Model):
    label = models.CharField(max_length=80)
    url = models.CharField(max_length=200)
    icon_class = models.CharField(
        max_length=80, help_text="Example: ti ti-brand-linkedin"
    )
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.label


class Skill(models.Model):
    CATEGORY_SKILLS = "skills"
    CATEGORY_TECHNOLOGIES = "technologies"
    CATEGORY_CHOICES = [
        (CATEGORY_SKILLS, "Skills"),
        (CATEGORY_TECHNOLOGIES, "Technologies"),
    ]

    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, default=CATEGORY_SKILLS
    )
    name = models.CharField(max_length=120)
    percent = models.PositiveSmallIntegerField(default=80)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["category", "sort_order", "id"]

    def __str__(self):
        return f"{self.name} ({self.percent}%)"


class Project(models.Model):
    title = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField()
    tags = models.CharField(
        max_length=250, blank=True, help_text="Comma-separated tags"
    )
    cover_image = models.FileField(upload_to="projects/covers/", blank=True)
    cover_image_url = models.CharField(
        max_length=500,
        blank=True,
        help_text="Optional external image URL ya /static/... path.",
    )
    published = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.title

    def _generate_unique_slug(self):
        base_slug = slugify(self.slug or self.title) or "project"
        candidate = base_slug
        counter = 2
        while Project.objects.exclude(pk=self.pk).filter(slug=candidate).exists():
            candidate = f"{base_slug}-{counter}"
            counter += 1
        return candidate

    def save(self, *args, **kwargs):
        self.slug = self._generate_unique_slug()
        super().save(*args, **kwargs)

    @property
    def display_cover_url(self):
        if self.cover_image:
            return self.cover_image.url
        return resolve_stored_asset_url(self.cover_image_url)

    @property
    def tag_list(self):
        return [tag.strip() for tag in self.tags.split(",") if tag.strip()]


class ProjectImage(models.Model):
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name="images"
    )
    image = models.FileField(upload_to="projects/gallery/", blank=True)
    image_url = models.CharField(
        max_length=500,
        blank=True,
        help_text="Optional external image URL ya /static/... path.",
    )
    alt_text = models.CharField(max_length=255, blank=True)
    caption = models.TextField(blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.project.title} image {self.sort_order + 1}"

    @property
    def display_url(self):
        if self.image:
            return self.image.url
        return resolve_stored_asset_url(self.image_url)
