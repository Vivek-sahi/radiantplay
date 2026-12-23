import React from 'react';
import { AgentDBPhase1 } from '../AgentDBPhase1';

/**
 * AgentDB for engineering (23 Dec 2026): Exploration 5 only, the PM's approach made Radiant-compliant
 * with the PRD's rules (~/agentdb-data-store/agentdb-prd.html). The gear menu has screens and states,
 * no explorations. The full prototype with every exploration stays at /playground/AgentDBPhase1.
 */
const AgentDBBuild: React.FC = () => <AgentDBPhase1 lock="x5" />;

export default AgentDBBuild;
