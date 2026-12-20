package esprit.msassurance.service;



import esprit.msassurance.entity.Guarantee;
import esprit.msassurance.repository.GuaranteeRepository;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@AllArgsConstructor
@Transactional
public class GuaranteeServiceImpl implements GuaranteeService {

    private final GuaranteeRepository guaranteeRepository;

    @Override
    public Guarantee createGuarantee(Guarantee guarantee) {

        if (guarantee.getName() == null ||
                guarantee.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Guarantee name is required"
            );
        }

        if (guarantee.getCoverageType() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Coverage type is required"
            );
        }

        if (guaranteeRepository.existsByName(guarantee.getName())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Guarantee name already exists"
            );
        }

        return guaranteeRepository.save(guarantee);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Guarantee> getAllGuarantees() {
        return guaranteeRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Guarantee getGuaranteeById(Long id) {
        return guaranteeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Guarantee not found"
                ));
    }

    @Override
    public Guarantee updateGuarantee(Long id, Guarantee updated) {

        Guarantee existing = getGuaranteeById(id);

        if (updated.getName() == null ||
                updated.getName().isBlank() ||
                updated.getCoverageType() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name and coverage type are required"
            );
        }

        if (!existing.getName().equals(updated.getName()) &&
                guaranteeRepository.existsByName(updated.getName())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Guarantee name already exists"
            );
        }

        existing.setName(updated.getName());
        existing.setDescription(updated.getDescription());
        existing.setCoverageType(updated.getCoverageType());

        return guaranteeRepository.save(existing);
    }

    @Override
    public void deleteGuarantee(Long id) {

        Guarantee guarantee = getGuaranteeById(id);

        guaranteeRepository.delete(guarantee);
    }
}