(function () {
  const DEFAULT_BUCKET = "portfolio-media";

  const rawConfig =
    window.PORTFOLIO_SUPABASE && typeof window.PORTFOLIO_SUPABASE === "object"
      ? window.PORTFOLIO_SUPABASE
      : {};

  const supabaseConfig = {
    url: String(rawConfig.url || "").trim(),
    anonKey: String(rawConfig.anonKey || "").trim(),
    bucket: String(rawConfig.bucket || DEFAULT_BUCKET).trim() || DEFAULT_BUCKET,
  };

  const isSupabaseConfigured = Boolean(supabaseConfig.url && supabaseConfig.anonKey);

  let supabaseClientPromise = null;

  async function loadSupabaseClient() {
    if (!isSupabaseConfigured) {
      throw new Error(
        "Supabase config missing hai. Pehle supabase-config.js mein project URL aur anon key add karo."
      );
    }

    if (!supabaseClientPromise) {
      supabaseClientPromise = import(
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
      )
        .then((module) => {
          if (!module || typeof module.createClient !== "function") {
            throw new Error("Supabase client load nahin hua.");
          }

          return module.createClient(supabaseConfig.url, supabaseConfig.anonKey, {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
            },
          });
        })
        .catch((error) => {
          supabaseClientPromise = null;
          const wrappedError = new Error(
            "Supabase library load nahin hui. Internet connection ya CDN access check karo."
          );
          wrappedError.cause = error;
          throw wrappedError;
        });
    }

    return supabaseClientPromise;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function slugify(value) {
    const normalized = String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    return normalized || "project";
  }

  function parseTags(rawValue) {
    if (Array.isArray(rawValue)) {
      return rawValue.map((tag) => String(tag || "").trim()).filter(Boolean);
    }

    return String(rawValue || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  function clampPercent(value) {
    const numberValue = Number(value || 0);
    return Math.max(1, Math.min(100, numberValue || 0));
  }

  function normalizeImage(item, index, title) {
    const imageUrl = String(item.image_url || item.imageUrl || item.src || "").trim();
    const imagePath = String(item.image_path || item.imagePath || "").trim();
    const caption = String(item.caption || "").trim();
    const altText =
      String(item.alt_text || item.altText || "").trim() || `${title} visual ${index + 1}`;

    return {
      id: item.id || `${slugify(title)}-image-${index + 1}`,
      imageUrl,
      imagePath,
      caption,
      altText,
      sortOrder: Number(item.sort_order ?? item.sortOrder ?? index),
    };
  }

  function normalizeProject(project, index) {
    const title = String(project.title || "Untitled Project").trim() || "Untitled Project";
    const images = Array.isArray(project.project_images)
      ? project.project_images
      : Array.isArray(project.images)
        ? project.images
        : [];

    const normalizedImages = images
      .map((item, imageIndex) => normalizeImage(item, imageIndex, title))
      .filter((item) => item.imageUrl)
      .sort((left, right) => left.sortOrder - right.sortOrder);

    const coverImageUrl =
      String(project.cover_image_url || project.coverImageUrl || "").trim() ||
      normalizedImages[0]?.imageUrl ||
      "";

    return {
      id: project.id || `${slugify(title)}-${index + 1}`,
      title,
      slug: String(project.slug || "").trim() || `${slugify(title)}-${index + 1}`,
      description: String(project.description || "").trim(),
      tags: parseTags(project.tags),
      coverImageUrl,
      coverImagePath: String(project.cover_image_path || project.coverImagePath || "").trim(),
      published: project.published !== false,
      sortOrder: Number(project.sort_order ?? project.sortOrder ?? index),
      images: normalizedImages,
    };
  }

  function normalizeSkill(item, index) {
    const category = item.category === "technologies" ? "technologies" : "skills";

    return {
      id: item.id || `${category}-${index + 1}`,
      category,
      name: String(item.name || "Untitled").trim() || "Untitled",
      percent: clampPercent(item.percent),
      sortOrder: Number(item.sort_order ?? item.sortOrder ?? index),
    };
  }

  async function ensureSupabaseConfigured() {
    return loadSupabaseClient();
  }

  async function getAdminSession() {
    const client = await ensureSupabaseConfigured();
    const { data, error } = await client.auth.getSession();

    if (error) {
      throw error;
    }

    return data.session;
  }

  function subscribeToAuth(callback) {
    if (!isSupabaseConfigured) {
      return function unsubscribeNoop() {};
    }

    let subscription = null;

    loadSupabaseClient()
      .then((client) => {
        const result = client.auth.onAuthStateChange((_event, session) => {
          callback(session);
        });
        subscription = result?.data?.subscription || null;
      })
      .catch(() => {
        subscription = null;
      });

    return function unsubscribe() {
      subscription?.unsubscribe();
    };
  }

  async function signInAdmin(email, password) {
    const client = await ensureSupabaseConfigured();
    return client.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || ""),
    });
  }

  async function signOutAdmin() {
    const client = await ensureSupabaseConfigured();
    return client.auth.signOut();
  }

  async function fetchProjects(options) {
    const client = await ensureSupabaseConfigured();
    const publishedOnly = !(options && options.publishedOnly === false);

    let query = client
      .from("projects")
      .select(
        `
          id,
          title,
          slug,
          description,
          tags,
          cover_image_url,
          cover_image_path,
          published,
          sort_order,
          created_at,
          project_images (
            id,
            image_url,
            image_path,
            alt_text,
            caption,
            sort_order,
            created_at
          )
        `
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (publishedOnly) {
      query = query.eq("published", true);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return (data || [])
      .map((project, index) => normalizeProject(project, index))
      .sort((left, right) => left.sortOrder - right.sortOrder);
  }

  async function fetchSkills() {
    const client = await ensureSupabaseConfigured();
    const { data, error } = await client
      .from("skills")
      .select("id, category, name, percent, sort_order, created_at")
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      throw error;
    }

    return (data || [])
      .map((item, index) => normalizeSkill(item, index))
      .sort((left, right) => {
        if (left.category === right.category) {
          return left.sortOrder - right.sortOrder;
        }

        return left.category.localeCompare(right.category);
      });
  }

  function sanitizeFileName(fileName) {
    const parts = String(fileName || "image").split(".");
    const extension = parts.length > 1 ? parts.pop() : "";
    const baseName = parts.join(".");
    const safeBase = slugify(baseName || "image");
    return extension ? `${safeBase}.${extension.toLowerCase()}` : safeBase;
  }

  async function uploadImages(files, folderName) {
    const client = await ensureSupabaseConfigured();
    const bucket = supabaseConfig.bucket || DEFAULT_BUCKET;
    const uploads = [];

    for (const [index, file] of Array.from(files).entries()) {
      const safeName = `${Date.now()}-${index + 1}-${sanitizeFileName(file.name)}`;
      const storagePath = `${folderName}/${safeName}`;

      const { error } = await client.storage.from(bucket).upload(storagePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

      if (error) {
        throw error;
      }

      const publicData = client.storage.from(bucket).getPublicUrl(storagePath);
      uploads.push({
        fileName: safeName,
        imagePath: storagePath,
        imageUrl: publicData?.data?.publicUrl || "",
      });
    }

    return uploads;
  }

  async function removeStoragePaths(paths) {
    const client = await ensureSupabaseConfigured();
    const bucket = supabaseConfig.bucket || DEFAULT_BUCKET;
    const uniquePaths = Array.from(new Set((paths || []).filter(Boolean)));

    if (!uniquePaths.length) {
      return;
    }

    const { error } = await client.storage.from(bucket).remove(uniquePaths);
    if (error) {
      throw error;
    }
  }

  async function renumberProjectImages(projectId, images) {
    const client = await ensureSupabaseConfigured();

    for (const [index, image] of images.entries()) {
      const { error } = await client
        .from("project_images")
        .update({ sort_order: index })
        .eq("id", image.id)
        .eq("project_id", projectId);

      if (error) {
        throw error;
      }
    }
  }

  async function updateProjectCover(projectId, image) {
    const client = await ensureSupabaseConfigured();
    const { error } = await client
      .from("projects")
      .update({
        cover_image_url: image?.imageUrl || "",
        cover_image_path: image?.imagePath || "",
      })
      .eq("id", projectId);

    if (error) {
      throw error;
    }
  }

  async function getRefreshedProject(projectId) {
    const refreshedProjects = await fetchProjects({ publishedOnly: false });
    return refreshedProjects.find((project) => project.id === projectId);
  }

  async function createProject(payload) {
    const client = await ensureSupabaseConfigured();
    const safeTitle = String(payload?.title || "").trim();
    const safeDescription = String(payload?.description || "").trim();
    const normalizedTags = parseTags(payload?.tags);
    const captionLines = String(payload?.galleryCaptions || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!safeTitle || !safeDescription) {
      throw new Error("Project title aur description required hain.");
    }

    const galleryFileList = Array.from(payload?.galleryFiles || []);
    const hasCover = payload?.coverFile instanceof File;
    const directCoverImageUrl = String(
      payload?.coverImageUrl || payload?.cover_image_url || ""
    ).trim();
    const directCoverImagePath = String(
      payload?.coverImagePath || payload?.cover_image_path || ""
    ).trim();
    const directGalleryItems = Array.isArray(payload?.galleryItems)
      ? payload.galleryItems
          .map((item, index) => {
            const imageUrl = String(
              item?.imageUrl || item?.image_url || item?.assetPath || item?.src || ""
            ).trim();

            if (!imageUrl) {
              return null;
            }

            return {
              imageUrl,
              imagePath: String(item?.imagePath || item?.image_path || "").trim(),
              altText:
                String(item?.altText || item?.alt_text || "").trim() ||
                `${safeTitle} visual ${index + 1}`,
              caption: String(item?.caption || "").trim(),
            };
          })
          .filter(Boolean)
      : [];

    if (
      !hasCover &&
      galleryFileList.length === 0 &&
      directGalleryItems.length === 0 &&
      !directCoverImageUrl
    ) {
      throw new Error("Kam az kam ek cover ya gallery image required hai.");
    }

    const projectSlug =
      String(payload?.slugOverride || "").trim() ||
      `${slugify(safeTitle)}-${Date.now().toString(36)}`;
    const storageFolder = `${projectSlug}-${Date.now().toString(36)}`;

    const [coverUploads, galleryUploadsRaw] = await Promise.all([
      hasCover ? uploadImages([payload.coverFile], `projects/${storageFolder}/cover`) : [],
      galleryFileList.length
        ? uploadImages(galleryFileList, `projects/${storageFolder}/gallery`)
        : [],
    ]);

    const galleryUploads = galleryUploadsRaw.map((item, index) => ({
      imageUrl: item.imageUrl,
      imagePath: item.imagePath,
      altText: `${safeTitle} visual ${index + 1}`,
      caption: captionLines[index] || `${safeTitle} gallery image ${index + 1}`,
    }));

    const coverUpload = coverUploads[0]
      ? {
          imageUrl: coverUploads[0].imageUrl,
          imagePath: coverUploads[0].imagePath,
          altText: `${safeTitle} cover image`,
          caption: captionLines[0] || `${safeTitle} gallery image 1`,
        }
      : null;

    const directCoverAsset = directCoverImageUrl
      ? {
          imageUrl: directCoverImageUrl,
          imagePath: directCoverImagePath,
          altText: `${safeTitle} cover image`,
          caption: captionLines[0] || `${safeTitle} gallery image 1`,
        }
      : null;

    const seededGalleryAssets = directGalleryItems.map((item, index) => ({
      imageUrl: item.imageUrl,
      imagePath: item.imagePath,
      altText: item.altText || `${safeTitle} visual ${index + 1}`,
      caption: item.caption || captionLines[index] || `${safeTitle} gallery image ${index + 1}`,
    }));

    const coverAsset =
      coverUpload || directCoverAsset || galleryUploads[0] || seededGalleryAssets[0] || null;

    const { data: createdProject, error: projectError } = await client
      .from("projects")
      .insert({
        title: safeTitle,
        slug: projectSlug,
        description: safeDescription,
        tags: normalizedTags,
        cover_image_url: coverAsset?.imageUrl || "",
        cover_image_path: coverAsset?.imagePath || "",
        sort_order: Number.isFinite(Number(payload?.sortOrder))
          ? Number(payload.sortOrder)
          : Date.now(),
        published: payload?.published !== false,
      })
      .select(
        "id, title, slug, description, tags, cover_image_url, cover_image_path, published, sort_order"
      )
      .single();

    if (projectError) {
      throw projectError;
    }

    const imagesToInsert =
      galleryUploads.length > 0
        ? galleryUploads
        : seededGalleryAssets.length > 0
          ? seededGalleryAssets
          : coverAsset
            ? [coverAsset]
            : [];

    if (imagesToInsert.length > 0) {
      const imagesPayload = imagesToInsert.map((item, index) => ({
        project_id: createdProject.id,
        image_url: item.imageUrl,
        image_path: item.imagePath || "",
        alt_text: item.altText || `${safeTitle} visual ${index + 1}`,
        caption: item.caption || captionLines[index] || `${safeTitle} gallery image ${index + 1}`,
        sort_order: index,
      }));

      const { error: imagesError } = await client.from("project_images").insert(imagesPayload);
      if (imagesError) {
        throw imagesError;
      }
    }

    return getRefreshedProject(createdProject.id);
  }

  async function updateProject(payload) {
    const client = await ensureSupabaseConfigured();
    const normalizedProject = normalizeProject(payload?.project || {}, 0);
    const safeTitle = String(payload?.title || "").trim();
    const safeDescription = String(payload?.description || "").trim();
    const normalizedTags = parseTags(payload?.tags);
    const newGalleryFiles = Array.from(payload?.galleryFiles || []);
    const captionLines = String(payload?.galleryCaptions || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!normalizedProject.id) {
      throw new Error("Project update ke liye valid project required hai.");
    }

    if (!safeTitle || !safeDescription) {
      throw new Error("Project title aur description required hain.");
    }

    const storageFolder = `${normalizedProject.slug || slugify(safeTitle)}-${Date.now().toString(36)}`;
    let nextCoverImageUrl = normalizedProject.coverImageUrl;
    let nextCoverImagePath = normalizedProject.coverImagePath;
    const pathsToRemove = [];

    if (payload?.coverFile instanceof File) {
      const coverUploadList = await uploadImages([payload.coverFile], `projects/${storageFolder}/cover`);
      const coverUpload = coverUploadList[0];
      if (normalizedProject.coverImagePath && normalizedProject.coverImagePath !== coverUpload.imagePath) {
        pathsToRemove.push(normalizedProject.coverImagePath);
      }
      nextCoverImageUrl = coverUpload.imageUrl;
      nextCoverImagePath = coverUpload.imagePath;
    }

    const { error: updateError } = await client
      .from("projects")
      .update({
        title: safeTitle,
        description: safeDescription,
        tags: normalizedTags,
        cover_image_url: nextCoverImageUrl || "",
        cover_image_path: nextCoverImagePath || "",
      })
      .eq("id", normalizedProject.id);

    if (updateError) {
      throw updateError;
    }

    if (newGalleryFiles.length > 0) {
      const uploadedGalleryAssets = await uploadImages(
        newGalleryFiles,
        `projects/${storageFolder}/gallery`
      );

      const nextSortStart = normalizedProject.images.length;
      const newImagesPayload = uploadedGalleryAssets.map((item, index) => ({
        project_id: normalizedProject.id,
        image_url: item.imageUrl,
        image_path: item.imagePath,
        alt_text: `${safeTitle} visual ${nextSortStart + index + 1}`,
        caption:
          captionLines[index] ||
          `${safeTitle} gallery image ${nextSortStart + index + 1}`,
        sort_order: nextSortStart + index,
      }));

      const { error: insertImagesError } = await client
        .from("project_images")
        .insert(newImagesPayload);

      if (insertImagesError) {
        throw insertImagesError;
      }

      if (!nextCoverImageUrl && uploadedGalleryAssets[0]) {
        await updateProjectCover(normalizedProject.id, uploadedGalleryAssets[0]);
      }
    }

    const safeRemovePaths = pathsToRemove.filter(Boolean);
    if (safeRemovePaths.length > 0) {
      await removeStoragePaths(safeRemovePaths);
    }

    return getRefreshedProject(normalizedProject.id);
  }

  async function saveProjectImageCaption(payload) {
    const client = await ensureSupabaseConfigured();
    const projectId = String(payload?.projectId || "").trim();
    const imageId = String(payload?.imageId || "").trim();
    const caption = String(payload?.caption || "").trim();

    if (!projectId || !imageId) {
      throw new Error("Project image caption save karne ke liye valid IDs required hain.");
    }

    const { error } = await client
      .from("project_images")
      .update({ caption })
      .eq("id", imageId)
      .eq("project_id", projectId);

    if (error) {
      throw error;
    }

    return getRefreshedProject(projectId);
  }

  async function replaceProjectImage(payload) {
    const client = await ensureSupabaseConfigured();
    const normalizedProject = normalizeProject(payload?.project || {}, 0);
    const imageId = String(payload?.imageId || "").trim();
    const replacementFile = payload?.file;

    if (!normalizedProject.id || !imageId || !(replacementFile instanceof File)) {
      throw new Error("Image replace karne ke liye valid project, image, aur file required hai.");
    }

    const targetImage = normalizedProject.images.find((item) => item.id === imageId);
    if (!targetImage) {
      throw new Error("Selected image nahin mili.");
    }

    const storageFolder = `${normalizedProject.slug || slugify(normalizedProject.title)}-${Date.now().toString(36)}`;
    const uploadList = await uploadImages([replacementFile], `projects/${storageFolder}/gallery`);
    const uploadedImage = uploadList[0];

    const { error } = await client
      .from("project_images")
      .update({
        image_url: uploadedImage.imageUrl,
        image_path: uploadedImage.imagePath,
      })
      .eq("id", imageId)
      .eq("project_id", normalizedProject.id);

    if (error) {
      throw error;
    }

    const isCover =
      (normalizedProject.coverImagePath &&
        targetImage.imagePath &&
        normalizedProject.coverImagePath === targetImage.imagePath) ||
      (!normalizedProject.coverImagePath &&
        normalizedProject.coverImageUrl &&
        normalizedProject.coverImageUrl === targetImage.imageUrl);

    if (isCover) {
      await updateProjectCover(normalizedProject.id, uploadedImage);
    }

    if (targetImage.imagePath && targetImage.imagePath !== uploadedImage.imagePath) {
      await removeStoragePaths([targetImage.imagePath]);
    }

    return getRefreshedProject(normalizedProject.id);
  }

  async function moveProjectImage(payload) {
    const normalizedProject = normalizeProject(payload?.project || {}, 0);
    const imageId = String(payload?.imageId || "").trim();
    const direction = Number(payload?.direction || 0);

    if (!normalizedProject.id || !imageId || !Number.isFinite(direction) || direction === 0) {
      throw new Error("Image move ke liye valid project, image, aur direction required hai.");
    }

    const currentIndex = normalizedProject.images.findIndex((item) => item.id === imageId);
    if (currentIndex === -1) {
      throw new Error("Selected image nahin mili.");
    }

    const nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= normalizedProject.images.length) {
      return normalizedProject;
    }

    const reorderedImages = [...normalizedProject.images];
    const [movedImage] = reorderedImages.splice(currentIndex, 1);
    reorderedImages.splice(nextIndex, 0, movedImage);
    await renumberProjectImages(normalizedProject.id, reorderedImages);

    return getRefreshedProject(normalizedProject.id);
  }

  async function deleteProjectImage(payload) {
    const client = await ensureSupabaseConfigured();
    const normalizedProject = normalizeProject(payload?.project || {}, 0);
    const imageId = String(payload?.imageId || "").trim();

    if (!normalizedProject.id || !imageId) {
      throw new Error("Image delete karne ke liye valid project aur image required hai.");
    }

    if (normalizedProject.images.length <= 1) {
      throw new Error("Project ki last image delete nahin ki ja sakti.");
    }

    const targetImage = normalizedProject.images.find((item) => item.id === imageId);
    if (!targetImage) {
      throw new Error("Selected image nahin mili.");
    }

    const { error } = await client
      .from("project_images")
      .delete()
      .eq("id", imageId)
      .eq("project_id", normalizedProject.id);

    if (error) {
      throw error;
    }

    const remainingImages = normalizedProject.images.filter((item) => item.id !== imageId);
    await renumberProjectImages(normalizedProject.id, remainingImages);

    const wasCover =
      (normalizedProject.coverImagePath &&
        targetImage.imagePath &&
        normalizedProject.coverImagePath === targetImage.imagePath) ||
      (!normalizedProject.coverImagePath &&
        normalizedProject.coverImageUrl &&
        normalizedProject.coverImageUrl === targetImage.imageUrl);

    if (wasCover && remainingImages[0]) {
      await updateProjectCover(normalizedProject.id, remainingImages[0]);
    }

    if (targetImage.imagePath) {
      await removeStoragePaths([targetImage.imagePath]);
    }

    return getRefreshedProject(normalizedProject.id);
  }

  async function deleteProject(project) {
    const client = await ensureSupabaseConfigured();
    const normalizedProject = normalizeProject(project || {}, 0);

    if (!normalizedProject.id) {
      throw new Error("Project delete karne ke liye valid project required hai.");
    }

    const imagePaths = normalizedProject.images.map((item) => item.imagePath).filter(Boolean);
    const coverPath = normalizedProject.coverImagePath ? [normalizedProject.coverImagePath] : [];
    const pathsToRemove = Array.from(new Set([...imagePaths, ...coverPath]));

    const { error } = await client.from("projects").delete().eq("id", normalizedProject.id);
    if (error) {
      throw error;
    }

    if (pathsToRemove.length > 0) {
      await removeStoragePaths(pathsToRemove);
    }
  }

  async function createSkill(payload) {
    const client = await ensureSupabaseConfigured();
    const safeCategory = payload?.category === "technologies" ? "technologies" : "skills";
    const safeName = String(payload?.name || "").trim();
    const safePercent = clampPercent(payload?.percent);

    if (!safeName) {
      throw new Error("Skill name required hai.");
    }

    const { data, error } = await client
      .from("skills")
      .insert({
        category: safeCategory,
        name: safeName,
        percent: safePercent,
        sort_order: Number.isFinite(Number(payload?.sortOrder))
          ? Number(payload.sortOrder)
          : Date.now(),
      })
      .select("id, category, name, percent, sort_order")
      .single();

    if (error) {
      throw error;
    }

    return normalizeSkill(data, 0);
  }

  async function updateSkill(payload) {
    const client = await ensureSupabaseConfigured();
    const skillId = String(payload?.id || payload?.skillId || "").trim();
    const safeCategory = payload?.category === "technologies" ? "technologies" : "skills";
    const safeName = String(payload?.name || "").trim();
    const safePercent = clampPercent(payload?.percent);

    if (!skillId || !safeName) {
      throw new Error("Skill update ke liye valid skill aur name required hai.");
    }

    const { data, error } = await client
      .from("skills")
      .update({
        category: safeCategory,
        name: safeName,
        percent: safePercent,
      })
      .eq("id", skillId)
      .select("id, category, name, percent, sort_order")
      .single();

    if (error) {
      throw error;
    }

    return normalizeSkill(data, 0);
  }

  async function deleteSkill(skillId) {
    const client = await ensureSupabaseConfigured();
    const { error } = await client.from("skills").delete().eq("id", skillId);
    if (error) {
      throw error;
    }
  }

  window.PortfolioSupabase = {
    supabaseConfig,
    isSupabaseConfigured,
    ensureSupabaseConfigured,
    escapeHtml,
    slugify,
    parseTags,
    clampPercent,
    getAdminSession,
    subscribeToAuth,
    signInAdmin,
    signOutAdmin,
    fetchProjects,
    fetchSkills,
    createProject,
    updateProject,
    saveProjectImageCaption,
    replaceProjectImage,
    moveProjectImage,
    deleteProjectImage,
    deleteProject,
    createSkill,
    updateSkill,
    deleteSkill,
  };
})();
