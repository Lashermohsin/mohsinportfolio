release: python manage.py collectstatic --noinput && python manage.py migrate --noinput
web: gunicorn website.wsgi:application --bind 0.0.0.0:8000 --workers 2 --threads 2 --timeout 120
