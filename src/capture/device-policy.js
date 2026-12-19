/** Participant sessions start muted but retain the user's device choices after joining. */
export async function configureDevicePermissions(browser, context, origin, listenOnly) {
  let session;
  try {
    const page = context.pages()[0];
    let browserContextId;
    if (page) {
      const target = await context.newCDPSession(page);
      try { browserContextId = (await target.send('Target.getTargetInfo')).targetInfo.browserContextId; }
      finally { await target.detach(); }
    }
    session = await browser.newBrowserCDPSession();
    for (const name of ['microphone', 'camera']) {
      await session.send('Browser.setPermission', {
        permission: { name }, setting:listenOnly || name==='camera'?'denied':'granted', origin,
        ...(browserContextId ? {browserContextId} : {}),
      });
    }
    return session;
  } catch (error) {
    await session?.detach().catch(() => {});
    if (listenOnly) await context.grantPermissions([], { origin });
    else throw new Error(`Cannot configure participant device permissions: ${error.message}`);
    return null;
  }
}
