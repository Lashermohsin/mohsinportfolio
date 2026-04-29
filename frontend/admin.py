from django.contrib import admin
from django.utils.html import format_html

from .models import NavigationItem, Project, ProjectImage, SiteSettings, Skill, SocialLink


admin.site.site_header = "Portfolio Admin"
admin.site.site_title = "Portfolio Admin"
admin.site.index_title = "Website Control Panel"


def render_admin_image_preview(image_url, alt_text):
    if not image_url:
        return "No image"

    return format_html(
        '<img src="{}" alt="{}" style="width: 120px; max-height: 84px; object-fit: cover; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.35);" />',
        image_url,
        alt_text,
    )


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    readonly_fields = ("profile_image_preview", "updated_at")
    fieldsets = (
        (
            "Brand & Hero",
            {
                "fields": (
                    "site_title",
                    "brand_name",
                    "hero_name",
                    "hero_subtitle",
                    "hero_bio",
                    "profile_image_preview",
                    "profile_image",
                    "profile_image_url",
                )
            },
        ),
        (
            "Hero Buttons",
            {
                "fields": (
                    "primary_cta_label",
                    "primary_cta_target",
                    "secondary_cta_label",
                    "secondary_cta_target",
                )
            },
        ),
        (
            "Section Copy",
            {
                "fields": (
                    "skills_heading",
                    "skills_intro",
                    "projects_heading",
                    "projects_intro",
                    "ai_heading",
                    "ai_intro",
                    "ai_placeholder",
                    "contact_heading",
                    "contact_intro",
                )
            },
        ),
        (
            "Contact Buttons",
            {
                "fields": (
                    "primary_contact_label",
                    "primary_contact_url",
                    "primary_contact_icon",
                    "secondary_contact_label",
                    "secondary_contact_url",
                    "secondary_contact_icon",
                )
            },
        ),
    )
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

    @admin.display(description="Current Profile Preview")
    def profile_image_preview(self, obj):
        if not obj:
            return "No image"
        return render_admin_image_preview(obj.profile_image_src, obj.hero_name or obj.brand_name)


@admin.register(NavigationItem)
class NavigationItemAdmin(admin.ModelAdmin):
    list_display = ("label", "location", "target", "sort_order", "is_active")
    list_editable = ("sort_order", "is_active")
    list_filter = ("location", "is_active")
    search_fields = ("label", "target", "icon_class")
    ordering = ("location", "sort_order", "id")


@admin.register(SocialLink)
class SocialLinkAdmin(admin.ModelAdmin):
    list_display = ("label", "url", "icon_class", "sort_order", "is_active")
    list_editable = ("sort_order", "is_active")
    search_fields = ("label", "url", "icon_class")
    ordering = ("sort_order", "id")


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "percent", "sort_order", "is_active")
    list_editable = ("category", "percent", "sort_order", "is_active")
    list_filter = ("category", "is_active")
    search_fields = ("name",)
    ordering = ("category", "sort_order", "id")


class ProjectImageInline(admin.TabularInline):
    model = ProjectImage
    extra = 1
    fields = ("sort_order", "preview", "image", "image_url", "alt_text", "caption")
    readonly_fields = ("preview",)

    @admin.display(description="Preview")
    def preview(self, obj):
        if not obj:
            return "No image"
        return render_admin_image_preview(obj.display_url, obj.alt_text or obj.project.title)


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("cover_preview", "title", "published", "sort_order", "updated_at")
    list_display_links = ("title",)
    list_editable = ("published", "sort_order")
    search_fields = ("title", "slug", "description", "tags")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ProjectImageInline]
    readonly_fields = ("cover_preview",)
    fieldsets = (
        (
            "Project Content",
            {
                "fields": (
                    "title",
                    "slug",
                    "description",
                    "tags",
                    "published",
                    "sort_order",
                )
            },
        ),
        (
            "Cover Image",
            {"fields": ("cover_preview", "cover_image", "cover_image_url")},
        ),
    )

    @admin.display(description="Cover")
    def cover_preview(self, obj):
        if not obj:
            return "No image"
        return render_admin_image_preview(obj.display_cover_url, f"{obj.title} cover")
