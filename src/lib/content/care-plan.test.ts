import { describe, expect, it } from "vitest";
import { CARE_PLAN, carePlanKey, toggleCarePlanTask } from "./care-plan";
import { DEFAULT_CHECKLIST, HOSPITAL_RECORDS_TITLE, hospitalRecordsTitle } from "./checklist";

describe("care-plan completion", () => {
  it("keeps existing baby milestones when a care task is checked", () => {
    expect(toggleCarePlanTask(["m_0_1"], "beta-2")).toEqual(["m_0_1", "care-plan:beta-2"]);
  });
  it("unchecks only the selected care task", () => {
    expect(toggleCarePlanTask(["m_0_1", carePlanKey("beta-2"), carePlanKey("us-1")], "beta-2")).toEqual(["m_0_1", "care-plan:us-1"]);
  });
  it("includes all eight complete supplied tasks without the truncated task", () => {
    const ids = CARE_PLAN.filter(category => category.id !== "trimester-32bj").flatMap(category => category.items.map(item => item.id));
    expect(ids).toEqual(["beta-2", "us-1", "progyny-storage", "us-2", "weaning", "healthy-beginnings", "book-ob", "register-32bj"]);
  });
  it("keeps the supplied second-trimester scan at week 22 on April 2, 2027", () => {
    const item = CARE_PLAN.flatMap(category => category.items).find(task => task.id === "anatomy-t2");
    expect(item?.title.EN).toBe("Week 22 (Apr 2, 2027): Second-Trimester Anatomy Ultrasound (T2)");
  });
  it("keeps the supplied 32BJ cutoff and benefit counts", () => {
    const item = CARE_PLAN.flatMap(category => category.items).find(task => task.id === "32bj-cutoff");
    expect(item?.title.EN).toBe("Before Week 32 (Jun 11): Final 32BJ Cutoff (866-230-3225), order 2 free breast pumps via Edgepark, claim free car seat/Pack 'n Play/carrier/monitor");
  });
  it("keeps the supplied PFL notice and newborn enrollment windows", () => {
    const items = CARE_PLAN.flatMap(category => category.items);
    expect(items.find(task => task.id === "hospital-pfl")?.title.EN).toContain("partner's 30-day NYS Paid Family Leave (PFL) notice");
    expect(items.find(task => task.id === "newborn-enrollment")?.title.EN).toBe("Within 30 Days of Birth (Aug 2027): Add newborn to 32BJ Health Fund (EDD Aug 6, 2027)");
  });
  it("replaces bag item one with NYC/32BJ documents in both languages", () => {
    expect(DEFAULT_CHECKLIST.find(item => item.id === 1)?.title).toBe(HOSPITAL_RECORDS_TITLE.fr);
    expect(hospitalRecordsTitle(HOSPITAL_RECORDS_TITLE.fr, "en")).toBe(HOSPITAL_RECORDS_TITLE.en);
  });
});
describe("Elmhurst hospital choice", () => {
  it("no task mentions Mount Sinai West and the bag item names Elmhurst", () => {
    expect(JSON.stringify(CARE_PLAN)).not.toContain("Mount Sinai");
    expect(HOSPITAL_RECORDS_TITLE.en).toContain("NYC Health + Hospitals/Elmhurst");
    expect(hospitalRecordsTitle("Dossier médical complet RMA/OB, carte 32BJ Anthem Health Fund, pièce d'identité avec photo & souhaits de naissance", "en")).toBe(HOSPITAL_RECORDS_TITLE.en);
  });
});
