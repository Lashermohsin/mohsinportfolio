web: gunicorn website.wsgi --log-file -
release: python manage.py collectstatic --noinput && python manage.py migrate --noinput && python manage.py populate_sample_data
