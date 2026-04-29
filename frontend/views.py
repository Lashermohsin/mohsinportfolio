from django.http import HttpResponse
from django.shortcuts import render

from .models import NavigationItem, Project, SiteSettings, Skill, SocialLink


def health(request):
    return HttpResponse("OK")


def index(request):
    site_settings = SiteSettings.objects.first() or SiteSettings(
        profile_image_url="/static/assets/mohsin.png"
    )
    projects = Project.objects.filter(published=True).prefetch_related("images")
    skills = Skill.objects.filter(
        category=Skill.CATEGORY_SKILLS, is_active=True
    ).order_by("sort_order", "id")
    technologies = Skill.objects.filter(
        category=Skill.CATEGORY_TECHNOLOGIES, is_active=True
    ).order_by("sort_order", "id")
    navigation_items = NavigationItem.objects.filter(is_active=True)
    social_links = SocialLink.objects.filter(is_active=True).order_by("sort_order", "id")

    context = {
        "site_settings": site_settings,
        "projects": projects,
        "skills": skills,
        "technologies": technologies,
        "header_navigation": navigation_items.filter(
            location=NavigationItem.LOCATION_HEADER
        ),
        "footer_navigation": navigation_items.filter(
            location=NavigationItem.LOCATION_FOOTER
        ),
        "social_links": social_links,
    }
    return render(request, "index.html", context)
