"use client";

import React from "react";
import PageHeader from "@shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@shared/ui/tabs";
import { useUrlParameter } from "@shared/lib/useUrlParameter";
import { BarriersTab } from "./BarriersTab";
import { MitigationsTab } from "./MitigationsTab";
import { CostsTab } from "./CostsTab";
import CatalogManager from "./CatalogManager";

const VALID_TABS = new Set(["barriers", "mitigations", "costs", "legacy"]);

export const CatalogWorkspace: React.FC = () => {
  const [tabParam, setTabParam] = useUrlParameter("tab");
  const activeTab = VALID_TABS.has(tabParam) ? tabParam : "barriers";

  return (
    <section className="min-w-0 space-y-6">
      <PageHeader
        title="Catalog"
        subtitle="Manage reusable mitigations, barriers, and unit costs."
        className="mb-0"
      />

      <Tabs
        value={activeTab}
        onValueChange={(next) => setTabParam(next === "barriers" ? "" : next)}
      >
        <TabsList aria-label="Catalog management sections">
          <TabsTrigger value="barriers">Barriers</TabsTrigger>
          <TabsTrigger value="mitigations">Mitigations</TabsTrigger>
          <TabsTrigger value="costs">Costs</TabsTrigger>
          <TabsTrigger value="legacy">Legacy XLSX</TabsTrigger>
        </TabsList>

        <TabsContent value="barriers">
          <BarriersTab />
        </TabsContent>

        <TabsContent value="mitigations">
          <MitigationsTab />
        </TabsContent>

        <TabsContent value="costs">
          <CostsTab />
        </TabsContent>

        <TabsContent value="legacy">
          <CatalogManager />
        </TabsContent>
      </Tabs>
    </section>
  );
};

export default CatalogWorkspace;
