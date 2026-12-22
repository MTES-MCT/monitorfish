package fr.gouv.cnsp.monitorfish.domain.use_cases.vessel

import fr.gouv.cnsp.monitorfish.config.UseCase
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.DIS
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.FAR
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardReason
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.SpeciesControlPrefill
import fr.gouv.cnsp.monitorfish.domain.repositories.LogbookReportRepository
import fr.gouv.cnsp.monitorfish.domain.use_cases.logbook.GetLogbookMessages

@UseCase
class GetSpeciesControlPrefillFromLogbook(
    private val logbookReportRepository: LogbookReportRepository,
    private val getLogbookMessages: GetLogbookMessages,
) {
    fun execute(cfr: String): List<SpeciesControlPrefill> {
        val trip = logbookReportRepository.findAllTrips(cfr).lastOrNull() ?: return emptyList()

        val messages =
            getLogbookMessages.execute(
                internalReferenceNumber = cfr,
                firstOperationDateTime = trip.firstOperationDateTime,
                lastOperationDateTime = trip.lastOperationDateTime,
                tripNumber = trip.tripNumber,
            )

        data class FarData(
            val faoZones: MutableSet<String>,
            var declaredWeight: Double,
        )

        // From FAR messages: one catch entry per (species, presentation), as the control is done per presentation.
        val farCatches =
            messages
                .filter { it.messageType == "FAR" }
                .mapNotNull { it.message as? FAR }
                .flatMap { it.hauls }
                .flatMap { it.catches }

        val farBySpeciesAndPresentation = mutableMapOf<Pair<String, String?>, FarData>()
        farCatches
            .filter { it.isOnboard }
            .forEach { catch ->
                val species = catch.species ?: return@forEach
                val data =
                    farBySpeciesAndPresentation.getOrPut(species to catch.presentation) {
                        FarData(mutableSetOf(), 0.0)
                    }
                catch.faoZone?.let { data.faoZones.add(it) }
                // FAR weights are live weight ("poids vif"): divide by the conversion factor to get the net
                // weight, so the declared quantity is comparable with the weights measured during the control.
                catch.weight?.let { weight ->
                    val conversionFactor = catch.conversionFactor?.takeIf { it > 0.0 } ?: 1.0
                    data.declaredWeight += weight / conversionFactor
                }
            }

        // From DIS and FAR messages: one discard entry per (species, DiscardReason). In DIS messages, DiscardReason is
        // given by the catch type (FLUX), otherwise DIM when the catch presentation is "DIM" (ERS), otherwise DIS.
        data class DisData(
            var rejectedWeight: Double,
            val faoZones: MutableSet<String>,
        )

        val disBySpeciesAndReason = mutableMapOf<Pair<String, DiscardReason>, DisData>()
        val disCatches =
            messages
                .filter { it.messageType == "DIS" }
                .mapNotNull { it.message as? DIS }
                .flatMap { it.catches }
                .map { catch ->
                    catch to
                        (
                            catch.catchType?.discardReason
                                ?: if (catch.presentation == "DIM") DiscardReason.DIM else DiscardReason.DIS
                        )
                }
        val farDiscardCatches =
            farCatches.mapNotNull { catch ->
                catch.catchType?.discardReason?.let { discardReason -> catch to discardReason }
            }
        (disCatches + farDiscardCatches)
            .forEach { (catch, discardReason) ->
                val species = catch.species ?: return@forEach
                val data = disBySpeciesAndReason.getOrPut(species to discardReason) { DisData(0.0, mutableSetOf()) }
                data.rejectedWeight += catch.weight ?: 0.0
                catch.faoZone?.let { data.faoZones.add(it) }
            }

        val catches =
            farBySpeciesAndPresentation.map { (key, farData) ->
                val (species, presentation) = key
                SpeciesControlPrefill(speciesCode = species).apply {
                    faoZones = farData.faoZones.toList().takeIf { it.isNotEmpty() }
                    presentationCodes = presentation?.let { listOf(it) }
                    declaredWeight = farData.declaredWeight.takeIf { it > 0.0 }
                }
            }

        val discards =
            disBySpeciesAndReason.map { (key, disData) ->
                val (species, reason) = key
                SpeciesControlPrefill(speciesCode = species).apply {
                    rejectedWeight = disData.rejectedWeight.takeIf { it > 0.0 }
                    discardReason = reason
                    faoZones = disData.faoZones.toList().takeIf { it.isNotEmpty() }
                }
            }

        return catches + discards
    }
}
