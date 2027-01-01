import { defineProject } from "@/domain/content/define";

/**
 * Jenkins CI/CD Migration and Agent Modernization.
 *
 * Professional work performed under an employer. It replaces the project
 * overview of the same name (DEC-091), whose record is kept, archived.
 *
 * CONFIDENTIALITY. The repository is public, so everything here must be safe to
 * read directly (ADR-011). Tools are named and their wiring is not (DEC-064),
 * and none of the following may ever appear:
 *   - hostnames, agent identifiers, IP addresses, or network topology
 *   - internal repository, application, environment, or pipeline identifiers
 *   - credentials, account identifiers, IAM policies, or access configuration
 *   - pipeline definitions, scripts, or configuration files
 *   - internal capacity, costs, or performance measurements
 *   - internal screenshots or logs
 *   - the names of colleagues or clients
 *   - unverified production status, ownership, or operational outcomes
 *
 * The wording is deliberate. Each sentence says only what was done and
 * verified, and the personal and team lines divide the work as Randi confirmed
 * it. A sentence that would read better by claiming more is not an improvement.
 *
 * Extended on 2026-12-31 in the wording Randi approved (DEC-103): when the
 * switch to the new agent was made, the scan result on the wrong commit, and
 * Gitleaks as a failing check. He improved that commit logic himself, which is
 * why the entry says "I improved" where DEC-087 says "helped resolve".
 */
export const jenkinsCiCdMigration = defineProject({
  id: "project-jenkins-ci-cd-migration",
  slug: "jenkins-ci-cd-migration-and-agent-modernization",
  title: "Jenkins CI/CD Migration and Agent Modernization",
  summary:
    "Migrated Jenkins build execution to a dedicated Ubuntu agent in AWS EC2 after an existing " +
    "cloud infrastructure subscription was discontinued, configuring the agent for " +
    "multi-architecture Docker builds.",

  projectType: "professional",
  disciplines: ["infrastructure"],
  role: "AI Delivery Engineer, Infrastructure Team — Jenkins build-agent migration and CI/CD pipeline work",
  deliveryStatus: "completed",
  period: "2026",

  context:
    "In August 2026 I joined the infrastructure team, where initial development and validation " +
    "of the Jenkins infrastructure began that month. Until the migration, build execution used " +
    "an existing Linux-based Jenkins agent on the previous build infrastructure.\n\n" +
    "In September 2026 the migration moved the agent's execution to an Ubuntu-based AWS EC2 " +
    "environment. It included configuring the agent, troubleshooting its connectivity, " +
    "validating its tooling, and verifying that its service persisted.",

  problem:
    "Following the discontinuation of an existing cloud infrastructure subscription, the Jenkins " +
    "build environment needed to be migrated to an alternative hosting platform. The migration " +
    "was driven by operational necessity and infrastructure continuity.\n\n" +
    "It was also part of a broader effort to modernize and standardize the team's Jenkins CI/CD " +
    "infrastructure. The wider objectives included a consistent build environment, " +
    "multi-architecture Docker builds, automated deployments across multiple environments, more " +
    "maintainable and reusable pipelines, and a more consistent environment for build and " +
    "deployment tooling. The effort also set out to address operational limitations of the " +
    "existing infrastructure.",

  personalResponsibilities: [
    "Set up and configure the Jenkins agent in the new AWS EC2 environment, prepare the environment it ran in, and establish its connection to the Jenkins controller.",
    "Configure and validate Docker Buildx and QEMU for Docker images targeting different CPU architectures, including AMD64 and ARM64.",
    "Configure the AWS CLI, and configure and validate the agent's AWS access.",
    "Install Google Chrome for the frontend unit tests, and verify that it was available and executable under the agent's execution account.",
    "Configure persistent agent execution through systemd, and verify that the agent recovered and reconnected after a reboot.",
    "Investigate and help resolve WebSocket connectivity, reverse-proxy configuration, file-permission, and environment PATH issues.",
    "In the wider CI/CD modernization, integrate Gitleaks for secret detection, improve quality-check workflows, and investigate pipeline failure reporting and false-success behavior.",
    "Support branch-based deployment workflows, role-based access controls and CI/CD workloads, and validate deployment and build behavior, in the same wider work.",
  ],

  teamResponsibilities: [
    "The migration was part of the infrastructure team's responsibilities, within its wider effort to modernize and standardize its Jenkins CI/CD infrastructure.",
  ],

  technicalApproach:
    "I prepared the new agent in its own environment, separate from the existing one. The new " +
    "agent was initially kept offline while I prepared its configuration and tooling, and it " +
    "kept the existing agent's identifier, to avoid unnecessary changes to existing CI/CD " +
    "definitions.\n\n" +
    "To support Docker images targeting different CPU architectures, including AMD64 and ARM64, " +
    "I configured Docker Buildx with QEMU emulation, and verified the emulation support, the " +
    "builders' availability, and the target architectures. As a technical consideration, " +
    "emulation lets one build environment support several architectures without a separate " +
    "native build agent for each, though emulated builds can add execution overhead.\n\n" +
    "I configured the AWS CLI, which supported AWS-related operations in the CI/CD environment, " +
    "and configured and validated the agent's AWS access. Headless Chrome was part of the " +
    "tooling too: the Jenkins quality-gate pipelines ran Angular frontend unit tests through " +
    "Karma, which needed it.\n\n" +
    "I established the agent's connection to the Jenkins controller, and configured the agent to " +
    "run persistently as a systemd service. The switch to the new agent was made when no Jenkins " +
    "jobs were running or waiting in the queue, so it interrupted no active build and left no " +
    "queued work unfinished.\n\n" +
    "EC2 provided a suitable platform for a dedicated Linux build agent and its CI/CD tooling, " +
    "and Ubuntu was compatible with the tools the agent needed, including Docker, Buildx, QEMU, " +
    "Java, the AWS tooling, and systemd.",

  workflowOrArchitecture:
    "Before the migration, build execution used an existing Linux-based Jenkins agent on the " +
    "previous build infrastructure.\n\n" +
    "The migration moved build execution to a dedicated Ubuntu agent in AWS EC2. The new agent " +
    "kept the existing agent's identifier, and was configured with:\n\n" +
    "- Docker Buildx and QEMU, for Docker images targeting different CPU architectures, " +
    "including AMD64 and ARM64;\n" +
    "- the AWS CLI, with the agent's AWS access configured and validated;\n" +
    "- Google Chrome, run headless for the frontend unit tests in the quality-gate pipelines;\n" +
    "- a systemd service, so the agent ran persistently, and recovered and reconnected after a " +
    "reboot.",

  // The text above, drawn as what the change replaced (DEC-076, backlog item
  // 11). Every label restates that text or Testing and Verification.
  diagram: {
    kind: "before-after",
    title: "Build execution before and after the agent migration",
    description:
      "Before the migration, build execution used an existing Linux-based Jenkins agent on the " +
      "previous build infrastructure. The migration moved build execution to a dedicated Ubuntu " +
      "agent in AWS EC2, configured with Docker Buildx and QEMU for AMD64 and ARM64 images, the " +
      "AWS CLI, headless Chrome, and a systemd service. On the new agent, its connectivity, " +
      "Docker and Docker Buildx, multi-architecture builds, AWS access, persistent execution " +
      "through systemd, and its recovery and reconnection after a reboot were verified. The new " +
      "agent kept the existing agent's identifier, to avoid unnecessary changes to existing " +
      "CI/CD definitions.",
    before: [
      { label: "Jenkins controller" },
      { label: "Linux-based build agent", detail: "on the previous build infrastructure" },
    ],
    after: [
      { label: "Jenkins controller" },
      { label: "Dedicated Ubuntu build agent", detail: "in AWS EC2" },
    ],
    change: "Build execution moved",
    features: [
      "Docker Buildx + QEMU",
      "AMD64 and ARM64 images",
      "AWS CLI",
      "Headless Chrome",
      "systemd service",
    ],
    checks: {
      label: "Verified on the new agent",
      items: [
        "Agent connectivity",
        "Docker and Docker Buildx",
        "Multi-architecture builds",
        "AWS access",
        "Persistent execution through systemd",
        "Recovery and reconnection after a reboot",
      ],
    },
    note: {
      title: "The new agent kept the existing agent's identifier.",
      body: "It was retained to avoid unnecessary changes to existing CI/CD definitions.",
    },
  },

  challenges: [
    {
      title: "The agent's WebSocket connection",
      description:
        "When the new agent first tried to connect, it could not establish its WebSocket " +
        "connection through the Jenkins controller's reverse proxy, although HTTPS connectivity " +
        "was available. I investigated the problem and helped apply the configuration correction " +
        "it needed, after which the agent connected.",
    },
    {
      title: "Frontend unit tests without a browser",
      description:
        "The Angular frontend unit tests in the Jenkins quality-gate pipelines ran through " +
        "Karma, in headless Chrome. On the new agent they initially failed, because it had no " +
        "Chrome or Chromium executable. I installed Google Chrome, and verified that it was " +
        "available and executable under the agent's execution account.",
    },
    {
      title: "File permissions and PATH",
      description:
        "File-permission and environment PATH issues also came up during the agent's " +
        "configuration. I investigated them and helped resolve them.",
    },
    {
      title: "A scan result on the wrong commit",
      description:
        "In the wider CI/CD work, while integrating Gitleaks, I encountered a case where Jenkins " +
        "reported a successful security scan but the pull request still showed the required " +
        "check as pending. The pipeline could take the target branch's commit for the head of " +
        "the pull request, particularly when that head was itself a merge commit, so the result " +
        "was published against the wrong commit. I improved the logic to explicitly identify " +
        "the pull request's head, its target branch, and the range to compare.",
    },
  ],

  decisionsAndTradeoffs: [
    {
      decision: "Keep the existing agent identifier in the new environment",
      rationale: "To avoid unnecessary changes to existing CI/CD definitions.",
    },
    {
      decision: "Build multi-architecture images with Docker Buildx and QEMU",
      rationale:
        "To support Docker images targeting different CPU architectures, including AMD64 and " +
        "ARM64, within the Jenkins build environment.",
      tradeoff: "Emulated builds can add execution overhead.",
    },
    {
      decision: "Run the agent as a systemd service",
      rationale:
        "For persistent agent execution: the agent kept running as a service, and recovered and " +
        "reconnected after a reboot.",
    },
  ],

  implementationSummary:
    "I set up and configured the Jenkins agent in the new Ubuntu-based AWS EC2 environment: " +
    "Docker Buildx and QEMU for multi-architecture images, the AWS CLI and the agent's AWS " +
    "access, Google Chrome for the frontend unit tests, its connection to the controller, and " +
    "its persistent execution through systemd. I investigated and helped resolve the " +
    "connectivity and configuration issues the setup ran into, and verified the result.\n\n" +
    "Beyond the agent, my contributions to the wider modernization included integrating Gitleaks " +
    "for secret detection, improving quality-check workflows, investigating pipeline failure " +
    "reporting and false-success behavior, supporting branch-based deployment workflows and " +
    "role-based access controls, and validating deployment and build behavior. Gitleaks was a " +
    "failing check rather than a warning-only one: when it detected a violation, the security " +
    "scan failed, and the failure was reported on the pull request, where it could be used as a " +
    "merge gate. In the wider optimization work, we also investigated architecture-specific " +
    "build requirements, and reduced unnecessary multi-architecture builds by building only the " +
    "platform each deployment environment required. These were part of the wider work, not " +
    "necessarily changes made in the migration itself.\n\n" +
    "The overall infrastructure architecture, the leadership of the migration, and the choice of " +
    "AWS EC2 are not attributed to me here.",

  testingAndVerification:
    "I verified the agent's connection to the Jenkins controller, Docker and Docker Buildx, the " +
    "availability of the Buildx builders, support for the AMD64 and ARM64 target architectures, " +
    "QEMU's emulation support, and the agent's AWS access. I verified that Google Chrome was " +
    "available and executable under the agent's execution account. I configured and checked the " +
    "agent's persistent execution through systemd, then rebooted the environment and verified " +
    "that the agent recovered and reconnected.",

  outcome:
    "The agent migration was completed and technically verified. The agent connected to Jenkins, " +
    "and Docker and Docker Buildx, multi-architecture build support, AWS access, persistent " +
    "execution through systemd, and the agent's recovery and reconnection after a reboot were " +
    "all verified.\n\n" +
    "No performance measurement is claimed for the migration.",

  lessonsLearned:
    "Migrating a CI/CD environment involves more than transferring build execution: the new " +
    "environment has to restore every operational capability that existing workflows depend on. " +
    "The frontend unit tests that failed on the new agent for lack of a Chrome executable were " +
    "one example.\n\n" +
    "The scan result on the wrong commit taught me that a successful pipeline run does not " +
    "necessarily mean that its external integrations, or the check it was meant to provide, have " +
    "succeeded.\n\n" +
    "If I approached a similar migration again, I would define the build agent's requirements " +
    "and dependencies before the migration, and establish a consistent, reproducible execution " +
    "environment. I would verify tooling, connectivity, permissions and service persistence, " +
    "validate representative CI/CD workloads before completing the migration, prepare a " +
    "documented rollback procedure, and establish performance baselines before introducing " +
    "significant infrastructure changes.",

  technologyIds: ["skill-jenkins", "skill-aws", "skill-docker", "skill-linux"],

  confidentialityNote:
    "This case study describes the build environment in general terms. Hostnames, identifiers, " +
    "network layout, credentials, access configuration, pipeline definitions, internal " +
    "measurements, and the names of colleagues and clients are intentionally excluded.",

  confidentialityClass: "sanitized",

  // Second, behind the jury integration (DEC-099): on Overall it takes the row
  // its overview had (DEC-091).
  featured: true,
  featuredPriority: 2,
  publicationStatus: "published",
  updatedAt: "2026-12-31",
});
