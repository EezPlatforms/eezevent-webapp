"use client";
import AppShell from "./AppShell";
export default function PageFrame({children, contentSx, publicProfile = false}) { return <AppShell contentSx={contentSx} publicProfile={publicProfile}>{children}</AppShell>; }
