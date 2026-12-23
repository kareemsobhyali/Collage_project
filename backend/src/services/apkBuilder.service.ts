import prisma from "../prisma.js";

export interface TriggerApkBuildResult {
  triggered: boolean;
  reason?: string;
}

/**
 * استدعاء GitHub Actions تلقائياً لبناء وتوقيع ملف APK مستقل لمطعم أو سوبرماركت
 * بدون أي استهلاك لمساحة أو موارد سيرفر الـ VPS.
 */
export async function triggerBranchApkBuild(branchId: string): Promise<TriggerApkBuildResult> {
  const token = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "kareemsobhyali/Collage_project").trim();
  const ref = (process.env.GITHUB_BRANCH || "main").trim();
  const publicBaseUrl = (process.env.PUBLIC_BASE_URL || "https://unifood.store").trim().replace(/\/+$/, "");

  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
    },
  });

  if (!branch) {
    return { triggered: false, reason: "الفرع غير موجود" };
  }

  if (!token) {
    await prisma.branch.update({
      where: { id: branch.id },
      data: {
        apkStatus: "NONE",
        apkError: "لم يتم ضبط متغير GITHUB_TOKEN على السيرفر بعد لتفعيل البناء التلقائي",
      },
    }).catch(() => {});
    return { triggered: false, reason: "GITHUB_TOKEN غير مضبوط في متغيرات البيئة" };
  }

  const slug = (branch.slug || branch.id).trim();
  const startUrl = `${publicBaseUrl}/${encodeURIComponent(slug)}`;
  const rawLogo = (branch.logoUrl || "").trim();
  const logoUrl = rawLogo
    ? (rawLogo.startsWith("http://") || rawLogo.startsWith("https://")
        ? rawLogo
        : `${publicBaseUrl}${rawLogo.startsWith("/") ? "" : "/"}${rawLogo}`)
    : "";
  const webhookUrl = `${publicBaseUrl}/api/webhooks/branch-apk-ready`;

  await prisma.branch.update({
    where: { id: branch.id },
    data: {
      apkStatus: "BUILDING",
      apkError: null,
    },
  });

  try {
    const endpoint = `https://api.github.com/repos/${repo}/actions/workflows/build-branch-apk.yml/dispatches`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref,
        inputs: {
          branch_id: branch.id,
          slug,
          app_name: branch.name,
          start_url: startUrl,
          logo_url: logoUrl,
          webhook_url: webhookUrl,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const msg = `GitHub API error (${response.status}): ${errText.slice(0, 200)}`;
      await prisma.branch.update({
        where: { id: branch.id },
        data: { apkStatus: "FAILED", apkError: msg },
      }).catch(() => {});
      return { triggered: false, reason: msg };
    }

    console.log(`[APK Factory] Triggered GitHub Actions build for "${branch.name}" (${slug}).`);
    return { triggered: true };
  } catch (err: any) {
    const msg = err?.message || "فشل الاتصال بـ GitHub Actions";
    await prisma.branch.update({
      where: { id: branch.id },
      data: { apkStatus: "FAILED", apkError: msg },
    }).catch(() => {});
    return { triggered: false, reason: msg };
  }
}
